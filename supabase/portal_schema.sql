-- PUSHP BAAL MELA 6.0 – OPTIONAL NON-DESTRUCTIVE ENHANCEMENTS
-- Uses existing Supabase tables (events, event_age_categories, event_questions,
-- participants, registrations, registration_counters, admin_users) without altering them.

CREATE TABLE IF NOT EXISTS public.event_rules (
  event_id text PRIMARY KEY REFERENCES public.events(id) ON DELETE CASCADE,
  rules jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.event_rules ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'event_rules' AND policyname = 'Public read event_rules'
  ) THEN
    CREATE POLICY "Public read event_rules" ON public.event_rules FOR SELECT USING (true);
  END IF;
END $$;

INSERT INTO storage.buckets (id, name, public)
VALUES ('registration-files', 'registration-files', false)
ON CONFLICT (id) DO NOTHING;

-- Atomic server-side registration deletion with orphan participant cleanup
CREATE OR REPLACE FUNCTION public.delete_registration_and_cleanup_participant(
  p_registration_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_participant_id uuid;
  v_pdf_path text;
  v_deleted_participant_id uuid;
BEGIN
  DELETE FROM public.registrations
  WHERE id = p_registration_id
  RETURNING participant_id, pdf_path
  INTO v_participant_id, v_pdf_path;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'deleted', false,
      'participant_id', null,
      'participant_deleted', false,
      'pdf_path', null
    );
  END IF;

  DELETE FROM public.participants p
  WHERE p.id = v_participant_id
    AND NOT EXISTS (
      SELECT 1
      FROM public.registrations r
      WHERE r.participant_id = v_participant_id
    )
  RETURNING p.id
  INTO v_deleted_participant_id;

  RETURN jsonb_build_object(
    'deleted', true,
    'participant_id', v_participant_id,
    'participant_deleted', v_deleted_participant_id IS NOT NULL,
    'pdf_path', v_pdf_path
  );
END;
$$;

-- Atomic bulk registration deletion with orphan participant cleanup
CREATE OR REPLACE FUNCTION public.delete_registrations_bulk_with_cleanup(
  p_registration_ids uuid[]
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deleted_reg_count integer := 0;
  v_deleted_part_count integer := 0;
  v_participant_ids uuid[];
  v_pdf_paths text[];
BEGIN
  WITH deleted_regs AS (
    DELETE FROM public.registrations
    WHERE id = ANY(p_registration_ids)
    RETURNING id, participant_id, pdf_path
  )
  SELECT
    count(*)::integer,
    COALESCE(array_agg(DISTINCT participant_id) FILTER (WHERE participant_id IS NOT NULL), ARRAY[]::uuid[]),
    COALESCE(array_agg(pdf_path) FILTER (WHERE pdf_path IS NOT NULL AND pdf_path <> ''), ARRAY[]::text[])
  INTO v_deleted_reg_count, v_participant_ids, v_pdf_paths
  FROM deleted_regs;

  IF array_length(v_participant_ids, 1) IS NOT NULL THEN
    WITH deleted_parts AS (
      DELETE FROM public.participants p
      WHERE p.id = ANY(v_participant_ids)
        AND NOT EXISTS (
          SELECT 1
          FROM public.registrations r
          WHERE r.participant_id = p.id
        )
      RETURNING p.id
    )
    SELECT count(*)::integer INTO v_deleted_part_count FROM deleted_parts;
  END IF;

  RETURN jsonb_build_object(
    'deleted_count', v_deleted_reg_count,
    'deleted_participants_count', v_deleted_part_count,
    'pdf_paths', to_jsonb(v_pdf_paths)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.delete_registration_and_cleanup_participant(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_registration_and_cleanup_participant(uuid) TO service_role;

REVOKE ALL ON FUNCTION public.delete_registrations_bulk_with_cleanup(uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_registrations_bulk_with_cleanup(uuid[]) TO service_role;

-- Non-destructive index for faster case-insensitive participant lookups (preserves all existing rows & constraints)
CREATE INDEX IF NOT EXISTS idx_participants_norm_child_parent
  ON public.participants (lower(trim(regexp_replace(participant_name, '\s+', ' ', 'g'))), lower(trim(regexp_replace(parent_name, '\s+', ' ', 'g'))));

-- Normalization helpers for global participant duplicate detection (excludes DOB)
CREATE OR REPLACE FUNCTION public.normalize_pbm_text(p_value text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT lower(trim(regexp_replace(COALESCE(p_value, ''), '\s+', ' ', 'g')));
$$;

CREATE OR REPLACE FUNCTION public.normalize_pbm_mobile(p_value text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN length(regexp_replace(COALESCE(p_value, ''), '\D', '', 'g')) > 10
      THEN right(regexp_replace(COALESCE(p_value, ''), '\D', '', 'g'), 10)
    ELSE regexp_replace(COALESCE(p_value, ''), '\D', '', 'g')
  END;
$$;

CREATE OR REPLACE FUNCTION public.normalize_pbm_address(p_value text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT COALESCE(
    NULLIF(lower(trim(regexp_replace(COALESCE(p_value, ''), '\s+', ' ', 'g'))), ''),
    'not provided'
  );
$$;

-- Atomic server-side event counter allocation (concurrency-safe, never decrements, avoids existing code collisions)
CREATE OR REPLACE FUNCTION public.allocate_event_registration_code(
  p_event_id text,
  p_id_prefix text
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_seq integer;
  v_clean_prefix text;
  v_suffix text;
  v_candidate text;
BEGIN
  v_clean_prefix := upper(trim(COALESCE(NULLIF(p_id_prefix, ''), 'PBM6')));
  LOOP
    INSERT INTO public.registration_counters (event_id, last_number)
    VALUES (p_event_id, 1)
    ON CONFLICT (event_id)
    DO UPDATE SET last_number = public.registration_counters.last_number + 1
    RETURNING last_number INTO v_seq;

    v_suffix := CASE WHEN v_seq < 100 THEN lpad(v_seq::text, 2, '0') ELSE v_seq::text END;

    IF right(v_clean_prefix, 1) = '-' THEN
      v_candidate := v_clean_prefix || v_suffix;
    ELSE
      v_candidate := v_clean_prefix || '-' || v_suffix;
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM public.registrations r WHERE r.registration_code = v_candidate
    ) THEN
      RETURN v_candidate;
    END IF;
  END LOOP;
END;
$$;

-- Atomic global participant registration (1 participant -> 1 event across Pushp Baal Mela 6.0)
-- Checks ALL registered participants & registrations across ALL 4 events (including cancelled), ignoring DOB.
-- Condition A: same child + parent + address -> BLOCK
-- Condition B: same child + parent + mobile -> BLOCK
-- Exception 1: different child name -> ALLOW
-- Exception 2: same child + parent, different mobile AND different address -> FLAG FOR ADMIN REVIEW
CREATE OR REPLACE FUNCTION public.register_participant_globally(
  p_event_id text,
  p_id_prefix text,
  p_category_code text,
  p_participant_name text,
  p_dob date,
  p_parent_name text,
  p_mobile text,
  p_address text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_norm_child text := public.normalize_pbm_text(p_participant_name);
  v_norm_parent text := public.normalize_pbm_text(p_parent_name);
  v_norm_mobile text := public.normalize_pbm_mobile(p_mobile);
  v_norm_address text := public.normalize_pbm_address(p_address);
  v_lock_key text := v_norm_child || '::' || v_norm_parent;
  v_safe_address text := COALESCE(NULLIF(trim(COALESCE(p_address, '')), ''), 'Not Provided');
  v_has_confirmed_dup boolean := false;
  v_has_review_match boolean := false;
  v_matched_codes text[] := ARRAY[]::text[];
  v_matched_ids uuid[] := ARRAY[]::uuid[];
  v_participant public.participants%ROWTYPE;
  v_registration public.registrations%ROWTYPE;
  v_reg_code text;
  v_answers jsonb := '{}'::jsonb;
BEGIN
  -- Serialize concurrent registration attempts for the same normalized (child_name, parent_name) pair
  PERFORM pg_advisory_xact_lock(hashtext(v_lock_key));

  -- Check Condition A (child + parent + address) or Condition B (child + parent + mobile) across ALL registrations (including cancelled)
  SELECT EXISTS (
    SELECT 1
    FROM public.registrations r
    JOIN public.participants p ON p.id = r.participant_id
    WHERE public.normalize_pbm_text(p.participant_name) = v_norm_child
      AND public.normalize_pbm_text(p.parent_name) = v_norm_parent
      AND (
        public.normalize_pbm_address(p.address) = v_norm_address
        OR (
          v_norm_mobile <> ''
          AND public.normalize_pbm_mobile(p.mobile) = v_norm_mobile
        )
      )
  )
  INTO v_has_confirmed_dup;

  IF v_has_confirmed_dup THEN
    RETURN jsonb_build_object('outcome', 'duplicate', 'duplicate', true);
  END IF;

  -- Check Exception 2: only child name and parent name match (neither address nor mobile matches)
  SELECT
    count(*) > 0,
    COALESCE(array_agg(r.registration_code ORDER BY r.created_at ASC), ARRAY[]::text[]),
    COALESCE(array_agg(r.id ORDER BY r.created_at ASC), ARRAY[]::uuid[])
  INTO v_has_review_match, v_matched_codes, v_matched_ids
  FROM public.registrations r
  JOIN public.participants p ON p.id = r.participant_id
  WHERE public.normalize_pbm_text(p.participant_name) = v_norm_child
    AND public.normalize_pbm_text(p.parent_name) = v_norm_parent;

  BEGIN
    INSERT INTO public.participants (
      participant_name,
      dob,
      parent_name,
      mobile,
      address
    )
    VALUES (
      trim(p_participant_name),
      p_dob,
      trim(p_parent_name),
      trim(p_mobile),
      v_safe_address
    )
    RETURNING * INTO v_participant;
  EXCEPTION
    WHEN unique_violation THEN
      SELECT * INTO v_participant
      FROM public.participants p
      WHERE lower(trim(p.participant_name)) = v_norm_child
        AND p.dob = p_dob
      LIMIT 1;

      IF NOT FOUND THEN
        RAISE;
      END IF;
  END;

  v_reg_code := public.allocate_event_registration_code(p_event_id, p_id_prefix);

  IF v_has_review_match THEN
    v_answers := jsonb_build_object(
      '_review_status', 'pending_review',
      '_review_reason', 'Matched existing participant on Child Name + Parent Name, with different Mobile Number and Address.',
      '_matched_registration_codes', to_jsonb(v_matched_codes),
      '_matched_registration_ids', to_jsonb(v_matched_ids),
      '_submitted_profile', jsonb_build_object(
        'participant_name', trim(p_participant_name),
        'dob', p_dob::text,
        'parent_name', trim(p_parent_name),
        'mobile', trim(p_mobile),
        'address', v_safe_address
      )
    );
  END IF;

  BEGIN
    INSERT INTO public.registrations (
      registration_code,
      participant_id,
      event_id,
      category_code,
      answers,
      status,
      pdf_path
    )
    VALUES (
      v_reg_code,
      v_participant.id,
      p_event_id,
      COALESCE(NULLIF(trim(p_category_code), ''), 'GENERAL'),
      v_answers,
      CASE WHEN v_has_review_match THEN 'pending_review' ELSE 'registered' END,
      NULL
    )
    RETURNING * INTO v_registration;
  EXCEPTION
    WHEN check_violation THEN
      INSERT INTO public.registrations (
        registration_code,
        participant_id,
        event_id,
        category_code,
        answers,
        status,
        pdf_path
      )
      VALUES (
        v_reg_code,
        v_participant.id,
        p_event_id,
        COALESCE(NULLIF(trim(p_category_code), ''), 'GENERAL'),
        v_answers,
        'registered',
        NULL
      )
      RETURNING * INTO v_registration;
  END;

  RETURN jsonb_build_object(
    'outcome', CASE WHEN v_has_review_match THEN 'review_required' ELSE 'created' END,
    'duplicate', false,
    'participant', to_jsonb(v_participant),
    'registration', to_jsonb(v_registration)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.allocate_event_registration_code(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.allocate_event_registration_code(text, text) TO service_role;

REVOKE ALL ON FUNCTION public.register_participant_globally(text, text, text, text, date, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.register_participant_globally(text, text, text, text, date, text, text, text) TO service_role;


