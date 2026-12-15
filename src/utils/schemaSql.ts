export const NON_DESTRUCTIVE_SCHEMA_SQL = `-- PUSHP BAAL MELA 6.0 – OPTIONAL NON-DESTRUCTIVE ENHANCEMENTS
-- Your existing tables (events, event_age_categories, event_questions,
-- participants, registrations, registration_counters, admin_users) are used directly.
-- This script only adds an optional event_rules table, private storage bucket,
-- and atomic deletion cleanup functions without modifying existing tables.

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
`;
