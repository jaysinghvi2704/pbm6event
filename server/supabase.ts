import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import path from 'path';

export const STORAGE_BUCKET = 'registration-files';

export interface SupabaseConfigStatus {
  configured: boolean;
  hasUrl: boolean;
  hasAnonKey: boolean;
  hasServiceRoleKey: boolean;
  hasAdminEmailRestriction: boolean;
  missingEnvVars: string[];
  configIssues: string[];
}

function firstNonEmpty(...values: Array<string | undefined>): string {
  for (const val of values) {
    const trimmed = val?.trim();
    if (trimmed) return trimmed;
  }
  return '';
}

export function resolveSupabaseEnv() {
  const url = firstNonEmpty(
    process.env.SUPABASE_URL,
    process.env.VITE_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_URL
  );
  const anonKey = firstNonEmpty(
    process.env.SUPABASE_ANON_KEY,
    process.env.SUPABASE_PUBLISHABLE_KEY,
    process.env.SUPABASE_PUBLISHABLE_DEFAULT_KEY,
    process.env.VITE_SUPABASE_ANON_KEY,
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
  const serviceKey = firstNonEmpty(
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    process.env.SUPABASE_SECRET_KEY
  );
  const adminEmail = firstNonEmpty(process.env.ADMIN_EMAIL).toLowerCase();

  const missingEnvVars: string[] = [];
  if (!url) missingEnvVars.push('SUPABASE_URL');
  if (!anonKey) missingEnvVars.push('SUPABASE_ANON_KEY (or SUPABASE_PUBLISHABLE_KEY)');
  if (!serviceKey) missingEnvVars.push('SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY)');

  const configIssues: string[] = [];
  if (url && !/^https?:\/\/.+/i.test(url)) {
    configIssues.push('SUPABASE_URL must be a valid https:// Supabase project URL.');
  }
  if (serviceKey && serviceKey.startsWith('sb_publishable_')) {
    configIssues.push(
      'Server secret key slot contains a publishable key. Set SUPABASE_SERVICE_ROLE_KEY or SUPABASE_SECRET_KEY to your private Supabase secret key.'
    );
  }

  return {
    url,
    anonKey,
    serviceKey,
    adminEmail,
    missingEnvVars,
    configIssues,
    configured: Boolean(url && anonKey && serviceKey && configIssues.length === 0),
  };
}

export function getSupabaseConfigStatus(): SupabaseConfigStatus {
  const env = resolveSupabaseEnv();

  return {
    configured: env.configured,
    hasUrl: Boolean(env.url),
    hasAnonKey: Boolean(env.anonKey),
    hasServiceRoleKey: Boolean(env.serviceKey),
    hasAdminEmailRestriction: Boolean(env.adminEmail),
    missingEnvVars: env.missingEnvVars,
    configIssues: env.configIssues,
  };
}

export function getServiceSupabase(): SupabaseClient {
  const { url, serviceKey, configIssues } = resolveSupabaseEnv();

  if (!url || !serviceKey) {
    throw new Error('Supabase server configuration is missing (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY or SUPABASE_SECRET_KEY).');
  }
  if (configIssues.length > 0) {
    throw new Error(configIssues[0]);
  }

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function getAuthSupabase(): SupabaseClient {
  const { url, anonKey, configIssues } = resolveSupabaseEnv();

  if (!url || !anonKey) {
    throw new Error('Supabase auth configuration is missing (SUPABASE_URL / SUPABASE_ANON_KEY or SUPABASE_PUBLISHABLE_KEY).');
  }
  if (configIssues.length > 0) {
    throw new Error(configIssues[0]);
  }

  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function isAuthorizedAdminEmail(email?: string | null): boolean {
  const { adminEmail } = resolveSupabaseEnv();
  if (!adminEmail) {
    return Boolean(email);
  }
  return Boolean(email && email.toLowerCase() === adminEmail);
}

export async function isAuthorizedAdminUser(
  supabase: SupabaseClient,
  user: User
): Promise<boolean> {
  if (!isAuthorizedAdminEmail(user.email)) {
    return false;
  }

  // Respect existing admin_users table if present
  const { data: adminRows, error } = await supabase
    .from('admin_users')
    .select('user_id');

  if (!error && Array.isArray(adminRows) && adminRows.length > 0) {
    return adminRows.some((row) => String(row.user_id) === user.id);
  }

  return true;
}

export async function verifyAdminRequest(
  authHeader: string | undefined
): Promise<{ user: User; token: string } | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;

  try {
    const authClient = getAuthSupabase();
    const { data, error } = await authClient.auth.getUser(token);
    if (error || !data?.user) {
      return null;
    }
    const serviceClient = getServiceSupabase();
    const allowed = await isAuthorizedAdminUser(serviceClient, data.user);
    if (!allowed) {
      return null;
    }
    return { user: data.user, token };
  } catch {
    return null;
  }
}

export async function checkRequiredTables(
  supabase: SupabaseClient
): Promise<{ tablesReady: boolean; missingTables: string[]; error?: string }> {
  const required = [
    'events',
    'event_age_categories',
    'event_questions',
    'participants',
    'registrations',
  ];
  const missingTables: string[] = [];

  for (const table of required) {
    const { error } = await supabase.from(table).select('*').limit(1);
    if (error) {
      const code = (error as { code?: string }).code || '';
      const msg = error.message || '';
      if (
        code === '42P01' ||
        code === 'PGRST205' ||
        msg.includes('does not exist') ||
        msg.includes('Could not find the table')
      ) {
        missingTables.push(table);
      } else {
        return {
          tablesReady: false,
          missingTables,
          error: msg,
        };
      }
    }
  }

  return {
    tablesReady: missingTables.length === 0,
    missingTables,
  };
}

export const DUPLICATE_PARTICIPANT_ERROR_MESSAGE =
  'This participant is already registered for Pushp Baal Mela 6.0. Each child is permitted to participate in only one event.';

export const REVIEW_REQUIRED_MESSAGE =
  'Your registration requires verification. Please contact the organising committee.';

export function normalizePhoneDigits(phone: string): string {
  return String(phone || '').replace(/\D/g, '');
}

export function normalizeMobileForIdentity(phone: string): string {
  const digits = normalizePhoneDigits(phone);
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function normalizeName(name: string): string {
  return String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function normalizeAddress(address: string | null | undefined): string {
  const normalized = normalizeName(address || '');
  return normalized || 'not provided';
}

export interface NormalizedParticipantIdentity {
  childName: string;
  parentName: string;
  mobile: string;
  address: string;
  childParentLockKey: string;
  identityKey: string;
}

export function buildParticipantIdentityKey(input: {
  participant_name?: string | null;
  parent_name?: string | null;
  mobile?: string | null;
  address?: string | null;
}): NormalizedParticipantIdentity {
  const childName = normalizeName(input.participant_name || '');
  const parentName = normalizeName(input.parent_name || '');
  const mobile = normalizeMobileForIdentity(input.mobile || '');
  const address = normalizeAddress(input.address);
  const childParentLockKey = `${childName}::${parentName}`;
  return {
    childName,
    parentName,
    mobile,
    address,
    childParentLockKey,
    identityKey: `${childName}::${parentName}::${mobile}::${address}`,
  };
}

export type DuplicateMatchOutcome = 'none' | 'duplicate' | 'review_required';

export function evaluateParticipantDuplicateMatch(
  existingRow: {
    participant_name?: string | null;
    parent_name?: string | null;
    mobile?: string | null;
    address?: string | null;
  },
  target: NormalizedParticipantIdentity
): { outcome: DuplicateMatchOutcome; reason: 'condition_a' | 'condition_b' | 'partial_child_parent' | 'none' } {
  const existing = buildParticipantIdentityKey(existingRow);

  if (!existing.childName || !target.childName || existing.childName !== target.childName) {
    return { outcome: 'none', reason: 'none' };
  }
  if (!existing.parentName || !target.parentName || existing.parentName !== target.parentName) {
    return { outcome: 'none', reason: 'none' };
  }

  // CONDITION A: same normalized child name + parent name + address
  if (existing.address === target.address) {
    return { outcome: 'duplicate', reason: 'condition_a' };
  }

  // CONDITION B: same normalized child name + parent name + mobile number
  if (existing.mobile && target.mobile && existing.mobile === target.mobile) {
    return { outcome: 'duplicate', reason: 'condition_b' };
  }

  // Exception 2: only child name and parent name match; neither address nor mobile matches -> flag for admin review
  return { outcome: 'review_required', reason: 'partial_child_parent' };
}

export function matchesNormalizedParticipantIdentity(
  row: {
    participant_name?: string | null;
    parent_name?: string | null;
    mobile?: string | null;
    address?: string | null;
  },
  target: NormalizedParticipantIdentity
): boolean {
  return evaluateParticipantDuplicateMatch(row, target).outcome === 'duplicate';
}

export function isRegistrationPendingReview(reg: {
  status?: unknown;
  answers?: unknown;
}): boolean {
  if (String(reg.status || '').trim().toLowerCase() === 'pending_review') {
    return true;
  }
  if (reg.answers && typeof reg.answers === 'object') {
    return (reg.answers as Record<string, unknown>)._review_status === 'pending_review';
  }
  return false;
}

const participantIdentityLocks = new Map<string, Promise<void>>();

async function withParticipantIdentityLock<T>(
  lockKey: string,
  task: () => Promise<T>
): Promise<T> {
  const previous = participantIdentityLocks.get(lockKey) ?? Promise.resolve();
  let releaseCurrent: () => void = () => {};
  const current = new Promise<void>((resolve) => {
    releaseCurrent = resolve;
  });
  const chained = previous.then(() => current);
  participantIdentityLocks.set(lockKey, chained);

  await previous;
  try {
    return await task();
  } finally {
    releaseCurrent();
    if (participantIdentityLocks.get(lockKey) === chained) {
      participantIdentityLocks.delete(lockKey);
    }
  }
}

export function formatCodeWithPrefix(idPrefix: string, seqNumber: number): string {
  const cleanPrefix = (idPrefix || 'PBM6').trim().toUpperCase();
  const padded = String(seqNumber).padStart(2, '0');
  return cleanPrefix.endsWith('-') ? `${cleanPrefix}${padded}` : `${cleanPrefix}-${padded}`;
}

export async function allocateEventRegistrationCode(
  supabase: SupabaseClient,
  eventId: string,
  idPrefix: string
): Promise<string> {
  // 1. Prefer atomic PostgreSQL counter RPC if installed
  const { data: rpcCode, error: rpcErr } = await supabase.rpc(
    'allocate_event_registration_code',
    {
      p_event_id: eventId,
      p_id_prefix: idPrefix,
    }
  );
  if (!rpcErr && typeof rpcCode === 'string' && rpcCode.trim()) {
    const rawCode = rpcCode.trim();
    const match = rawCode.match(/(\d+)$/);
    if (match) {
      const seqNum = Number.parseInt(match[1], 10);
      if (Number.isFinite(seqNum) && seqNum > 0) {
        const twoDigitCandidate = formatCodeWithPrefix(idPrefix, seqNum);
        if (twoDigitCandidate === rawCode) {
          return rawCode;
        }
        const { data: existingTwoDigit } = await supabase
          .from('registrations')
          .select('id')
          .eq('registration_code', twoDigitCandidate)
          .maybeSingle();
        if (!existingTwoDigit) {
          return twoDigitCandidate;
        }
      } else {
        return rawCode;
      }
    } else {
      return rawCode;
    }
  }

  // 2. Compare-and-swap loop over registration_counters (never decrements; skips any existing code collisions)
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const { data: counterRow, error: readErr } = await supabase
      .from('registration_counters')
      .select('event_id, last_number')
      .eq('event_id', eventId)
      .maybeSingle();

    if (readErr) {
      const { data: existingCodes } = await supabase
        .from('registrations')
        .select('registration_code')
        .eq('event_id', eventId);
      let maxNum = 0;
      for (const row of existingCodes || []) {
        const m = String(row.registration_code || '').match(/(\d+)$/);
        if (m) {
          const val = Number(m[1]);
          if (Number.isFinite(val) && val > maxNum) maxNum = val;
        }
      }
      return formatCodeWithPrefix(idPrefix, maxNum + 1 + attempt);
    }

    if (!counterRow) {
      const { data: existingCodes } = await supabase
        .from('registrations')
        .select('registration_code')
        .eq('event_id', eventId);
      let maxNum = 0;
      for (const row of existingCodes || []) {
        const m = String(row.registration_code || '').match(/(\d+)$/);
        if (m) {
          const val = Number(m[1]);
          if (Number.isFinite(val) && val > maxNum) maxNum = val;
        }
      }
      const initialNext = maxNum + 1;
      const { error: insertCounterErr } = await supabase
        .from('registration_counters')
        .insert({ event_id: eventId, last_number: initialNext });
      if (!insertCounterErr) {
        const candidate = formatCodeWithPrefix(idPrefix, initialNext);
        const { data: existing } = await supabase
          .from('registrations')
          .select('id')
          .eq('registration_code', candidate)
          .maybeSingle();
        if (!existing) {
          return candidate;
        }
      }
      continue;
    }

    const currentNumber = Number(counterRow.last_number || 0);
    const nextNumber = currentNumber + 1;

    const { data: updated, error: updateErr } = await supabase
      .from('registration_counters')
      .update({ last_number: nextNumber })
      .eq('event_id', eventId)
      .eq('last_number', currentNumber)
      .select('last_number')
      .maybeSingle();

    if (!updateErr && updated) {
      const candidate = formatCodeWithPrefix(idPrefix, nextNumber);
      const { data: existing } = await supabase
        .from('registrations')
        .select('id')
        .eq('registration_code', candidate)
        .maybeSingle();
      if (!existing) {
        return candidate;
      }
      // If an older pre-existing registration already uses this code (e.g., SB-0003 ahead of counter),
      // advance cleanly on the next iteration without decrementing counters.
    }
  }

  throw new Error('Could not allocate a unique registration ID. Please try again.');
}

function escapeIlikeToken(token: string): string {
  return token.replace(/[\\%_]/g, '\\$&');
}

interface RegisteredParticipantCandidate {
  participant: Record<string, unknown>;
  registrations: Array<{
    id: string;
    registration_code: string;
    event_id: string;
    status: string;
    created_at: string;
  }>;
  match: ReturnType<typeof evaluateParticipantDuplicateMatch>;
}

async function findChildParentRegisteredCandidates(
  supabase: SupabaseClient,
  identity: NormalizedParticipantIdentity
): Promise<RegisteredParticipantCandidate[]> {
  const words = identity.childName.split(' ').filter(Boolean);
  const pattern =
    words.length > 0 ? `%${words.map(escapeIlikeToken).join('%')}%` : '%';

  const { data: candidateParticipants, error: partErr } = await supabase
    .from('participants')
    .select('*')
    .ilike('participant_name', pattern)
    .order('created_at', { ascending: true });

  if (partErr) throw partErr;

  const sameChildParent = ((candidateParticipants || []) as Array<Record<string, unknown>>).filter(
    (row) => {
      const rowChild = normalizeName(String(row.participant_name || ''));
      const rowParent = normalizeName(String(row.parent_name || ''));
      return rowChild === identity.childName && rowParent === identity.parentName;
    }
  );

  if (sameChildParent.length === 0) {
    return [];
  }

  const candidateIds = sameChildParent.map((p) => String(p.id || '')).filter(Boolean);

  // Include ALL registrations (including cancelled!) across ALL four events
  const { data: regRows, error: regErr } = await supabase
    .from('registrations')
    .select('id, registration_code, participant_id, event_id, status, created_at')
    .in('participant_id', candidateIds)
    .order('created_at', { ascending: true });

  if (regErr) throw regErr;

  const regsByParticipant = new Map<string, RegisteredParticipantCandidate['registrations']>();
  for (const reg of (regRows || []) as Array<Record<string, unknown>>) {
    const pid = String(reg.participant_id || '');
    if (!pid) continue;
    const list = regsByParticipant.get(pid) || [];
    list.push({
      id: String(reg.id || ''),
      registration_code: String(reg.registration_code || ''),
      event_id: String(reg.event_id || ''),
      status: String(reg.status || 'registered'),
      created_at: String(reg.created_at || ''),
    });
    regsByParticipant.set(pid, list);
  }

  const results: RegisteredParticipantCandidate[] = [];
  for (const part of sameChildParent) {
    const pid = String(part.id || '');
    const regs = regsByParticipant.get(pid) || [];
    if (regs.length === 0) continue; // Only registered participants trigger duplicate/review checks
    results.push({
      participant: part,
      registrations: regs,
      match: evaluateParticipantDuplicateMatch(
        {
          participant_name: String(part.participant_name || ''),
          parent_name: String(part.parent_name || ''),
          mobile: String(part.mobile || ''),
          address: String(part.address || ''),
        },
        identity
      ),
    });
  }

  return results;
}

export type GlobalRegistrationCreationResult =
  | {
      outcome: 'duplicate';
    }
  | {
      outcome: 'review_required';
      participant: Record<string, unknown>;
      registration: Record<string, unknown>;
    }
  | {
      outcome: 'created';
      participant: Record<string, unknown>;
      registration: Record<string, unknown>;
    };

async function insertParticipantForSubmission(
  supabase: SupabaseClient,
  input: {
    participantName: string;
    dob: string;
    parentName: string;
    mobile: string;
    safeAddress: string;
    allowReuseRegisteredIfConflict: boolean;
  }
): Promise<{
  participant: Record<string, unknown>;
  createdFresh: boolean;
  reusedHistorical: boolean;
}> {
  const { data: createdPart, error: createPartErr } = await supabase
    .from('participants')
    .insert({
      participant_name: input.participantName.trim(),
      dob: input.dob,
      parent_name: input.parentName.trim(),
      mobile: input.mobile.trim(),
      address: input.safeAddress,
    })
    .select('*')
    .single();

  if (!createPartErr && createdPart) {
    return {
      participant: createdPart as Record<string, unknown>,
      createdFresh: true,
      reusedHistorical: false,
    };
  }

  // Handle legacy unique constraint on (normalized_name, dob) without altering historical records
  if ((createPartErr as { code?: string } | null)?.code === '23505') {
    const normChild = normalizeName(input.participantName);
    const { data: existingDobMatches } = await supabase
      .from('participants')
      .select('*')
      .eq('normalized_name', normChild)
      .eq('dob', input.dob);

    for (const candidate of (existingDobMatches || []) as Array<Record<string, unknown>>) {
      const { data: candidateRegs } = await supabase
        .from('registrations')
        .select('id')
        .eq('participant_id', String(candidate.id))
        .limit(1);
      if (!candidateRegs || candidateRegs.length === 0) {
        const { data: updatedOrphan } = await supabase
          .from('participants')
          .update({
            parent_name: input.parentName.trim(),
            mobile: input.mobile.trim(),
            address: input.safeAddress,
          })
          .eq('id', String(candidate.id))
          .select('*')
          .single();
        return {
          participant: (updatedOrphan || candidate) as Record<string, unknown>,
          createdFresh: false,
          reusedHistorical: false,
        };
      }
    }

    if (input.allowReuseRegisteredIfConflict && existingDobMatches && existingDobMatches.length > 0) {
      // Preserve historical participant untouched; submitted details are saved in registration answers._submitted_profile
      return {
        participant: existingDobMatches[0] as Record<string, unknown>,
        createdFresh: false,
        reusedHistorical: true,
      };
    }
  }

  throw createPartErr || new Error('Failed to create participant record.');
}

async function insertRegistrationRecord(
  supabase: SupabaseClient,
  payload: {
    registration_code: string;
    participant_id: string;
    event_id: string;
    category_code: string;
    answers: Record<string, unknown>;
    preferredStatus: string;
  }
): Promise<Record<string, unknown>> {
  const { data: inserted, error: insertErr } = await supabase
    .from('registrations')
    .insert({
      registration_code: payload.registration_code,
      participant_id: payload.participant_id,
      event_id: payload.event_id,
      category_code: payload.category_code,
      answers: payload.answers,
      status: payload.preferredStatus,
      pdf_path: null,
    })
    .select('*')
    .single();

  if (!insertErr && inserted) {
    return inserted as Record<string, unknown>;
  }

  // If `registrations.status` has a strict CHECK constraint disallowing 'pending_review',
  // store status='registered' while keeping `_review_status: 'pending_review'` inside `answers`.
  if (
    payload.preferredStatus === 'pending_review' &&
    insertErr &&
    (insertErr as { code?: string }).code === '23514'
  ) {
    const { data: fallbackInserted, error: fallbackErr } = await supabase
      .from('registrations')
      .insert({
        registration_code: payload.registration_code,
        participant_id: payload.participant_id,
        event_id: payload.event_id,
        category_code: payload.category_code,
        answers: payload.answers,
        status: 'registered',
        pdf_path: null,
      })
      .select('*')
      .single();

    if (!fallbackErr && fallbackInserted) {
      return fallbackInserted as Record<string, unknown>;
    }
    throw fallbackErr || new Error('Failed to save registration for review.');
  }

  throw insertErr || new Error('Failed to save registration.');
}

export async function createGlobalUniqueRegistration(
  supabase: SupabaseClient,
  input: {
    eventId: string;
    idPrefix: string;
    categoryCode: string;
    participantName: string;
    dob: string;
    parentName: string;
    mobile: string;
    address: string;
  }
): Promise<GlobalRegistrationCreationResult> {
  const safeAddress = input.address.trim() || 'Not Provided';
  const identity = buildParticipantIdentityKey({
    participant_name: input.participantName,
    parent_name: input.parentName,
    mobile: input.mobile,
    address: safeAddress,
  });

  // 1. Prefer atomic PostgreSQL transaction RPC if installed in Supabase
  const { data: rpcData, error: rpcErr } = await supabase.rpc(
    'register_participant_globally',
    {
      p_event_id: input.eventId,
      p_id_prefix: input.idPrefix,
      p_category_code: input.categoryCode,
      p_participant_name: input.participantName.trim(),
      p_dob: input.dob,
      p_parent_name: input.parentName.trim(),
      p_mobile: input.mobile.trim(),
      p_address: safeAddress,
    }
  );

  if (!rpcErr && rpcData && typeof rpcData === 'object') {
    const resObj = rpcData as {
      outcome?: string;
      duplicate?: boolean;
      participant?: Record<string, unknown>;
      registration?: Record<string, unknown>;
    };
    if (resObj.outcome === 'duplicate' || resObj.duplicate) {
      return { outcome: 'duplicate' };
    }
    if (
      resObj.outcome === 'review_required' &&
      resObj.participant &&
      resObj.registration
    ) {
      return {
        outcome: 'review_required',
        participant: resObj.participant,
        registration: resObj.registration,
      };
    }
    if (resObj.participant && resObj.registration) {
      return {
        outcome: 'created',
        participant: resObj.participant,
        registration: resObj.registration,
      };
    }
  }

  if (rpcErr && !isMissingRpcError(rpcErr)) {
    throw rpcErr;
  }

  // 2. Concurrency-safe server fallback serialized per normalized (childName, parentName) pair
  return withParticipantIdentityLock(identity.childParentLockKey, async () => {
    const registeredCandidates = await findChildParentRegisteredCandidates(
      supabase,
      identity
    );

    const confirmedDuplicate = registeredCandidates.find(
      (c) => c.match.outcome === 'duplicate'
    );
    if (confirmedDuplicate) {
      return { outcome: 'duplicate' };
    }

    const reviewCandidates = registeredCandidates.filter(
      (c) => c.match.outcome === 'review_required'
    );
    const needsReview = reviewCandidates.length > 0;

    const {
      participant: participantRecord,
      createdFresh,
    } = await insertParticipantForSubmission(supabase, {
      participantName: input.participantName,
      dob: input.dob,
      parentName: input.parentName,
      mobile: input.mobile,
      safeAddress,
      allowReuseRegisteredIfConflict: needsReview,
    });

    const participantId = String(participantRecord.id);

    // Cross-container race guard BEFORE incrementing registration_counters (skip only when reusing a review-conflict ID)
    if (createdFresh) {
      const postInsertCandidates = await findChildParentRegisteredCandidates(
        supabase,
        identity
      );
      if (postInsertCandidates.some((c) => c.match.outcome === 'duplicate')) {
        await supabase.from('participants').delete().eq('id', participantId);
        return { outcome: 'duplicate' };
      }
    }

    const registrationCode = await allocateEventRegistrationCode(
      supabase,
      input.eventId,
      input.idPrefix
    );

    const matchedRegCodes = Array.from(
      new Set(
        reviewCandidates.flatMap((c) =>
          c.registrations.map((r) => r.registration_code)
        )
      )
    );
    const matchedRegIds = Array.from(
      new Set(
        reviewCandidates.flatMap((c) => c.registrations.map((r) => r.id))
      )
    );

    const answersPayload: Record<string, unknown> = needsReview
      ? {
          _review_status: 'pending_review',
          _review_reason:
            'Matched existing participant on Child Name + Parent Name, with different Mobile Number and Address.',
          _matched_registration_codes: matchedRegCodes,
          _matched_registration_ids: matchedRegIds,
          _submitted_profile: {
            participant_name: input.participantName.trim(),
            dob: input.dob,
            parent_name: input.parentName.trim(),
            mobile: input.mobile.trim(),
            address: safeAddress,
          },
        }
      : {};

    let insertedReg: Record<string, unknown>;
    try {
      insertedReg = await insertRegistrationRecord(supabase, {
        registration_code: registrationCode,
        participant_id: participantId,
        event_id: input.eventId,
        category_code: input.categoryCode,
        answers: answersPayload,
        preferredStatus: needsReview ? 'pending_review' : 'registered',
      });
    } catch (insertErr) {
      if (createdFresh) {
        await supabase.from('participants').delete().eq('id', participantId);
      }
      if ((insertErr as { code?: string } | null)?.code === '23505') {
        return { outcome: 'duplicate' };
      }
      throw insertErr;
    }

    // Final cross-process race verification across all Condition A / B registered candidates
    const finalCandidates = await findChildParentRegisteredCandidates(
      supabase,
      identity
    );
    const duplicateRegIds = finalCandidates
      .filter((c) => c.match.outcome === 'duplicate')
      .flatMap((c) => c.registrations.map((r) => r));

    if (duplicateRegIds.length > 1) {
      const sorted = [...duplicateRegIds].sort((a, b) => {
        const t = a.created_at.localeCompare(b.created_at);
        return t !== 0 ? t : a.id.localeCompare(b.id);
      });
      const winnerId = sorted[0]?.id;
      const insertedId = String(insertedReg.id);
      if (winnerId && winnerId !== insertedId) {
        await supabase.from('registrations').delete().eq('id', insertedId);
        if (createdFresh) {
          await supabase.from('participants').delete().eq('id', participantId);
        }
        return { outcome: 'duplicate' };
      }
    }

    return {
      outcome: needsReview ? 'review_required' : 'created',
      participant: participantRecord,
      registration: insertedReg,
    };
  });
}

export async function uploadRegistrationAttachment(
  supabase: SupabaseClient,
  eventId: string,
  registrationCode: string,
  attachment: {
    fileName: string;
    mimeType: string;
    base64Data: string;
  }
): Promise<string> {
  const allowedMimes: Record<string, string> = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'application/pdf': '.pdf',
  };

  const ext = allowedMimes[attachment.mimeType.toLowerCase()];
  if (!ext) {
    throw new Error('Only JPG, PNG, or PDF attachments are supported.');
  }

  const cleanBase64 = attachment.base64Data.includes(',')
    ? attachment.base64Data.split(',')[1]
    : attachment.base64Data;
  const buffer = Buffer.from(cleanBase64, 'base64');

  if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
    throw new Error('Attachment must be non-empty and under 5 MB.');
  }

  const safeEvent = eventId.toLowerCase().replace(/[^a-z0-9_-]/g, '') || 'event';
  const safeReg = registrationCode.toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const objectPath = path.posix.join(safeEvent, `${safeReg}${ext}`);

  const { data: buckets } = await supabase.storage.listBuckets();
  const bucketExists = (buckets || []).some((b) => b.id === STORAGE_BUCKET);
  if (!bucketExists) {
    await supabase.storage.createBucket(STORAGE_BUCKET, { public: false });
  }

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(objectPath, buffer, {
      contentType: attachment.mimeType,
      upsert: false,
    });

  if (error) {
    throw new Error(`Storage upload failed: ${error.message}`);
  }

  return objectPath;
}

function isMissingRpcError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = String((error as { code?: string }).code || '');
  const msg = String((error as { message?: string }).message || '');
  return (
    code === 'PGRST202' ||
    code === '42883' ||
    msg.includes('Could not find the function') ||
    msg.includes('does not exist')
  );
}

async function removeStorageAttachments(
  supabase: SupabaseClient,
  paths: string[]
): Promise<void> {
  const cleanPaths = paths.map((p) => String(p).trim()).filter(Boolean);
  if (cleanPaths.length === 0) return;
  await supabase.storage.from(STORAGE_BUCKET).remove(cleanPaths);
}

export interface DeleteRegistrationResult {
  deleted: boolean;
  participantId: string | null;
  participantDeleted: boolean;
}

export interface BulkDeleteRegistrationsResult {
  deletedCount: number;
  deletedParticipantsCount: number;
}

export async function deleteRegistrationWithParticipantCleanup(
  supabase: SupabaseClient,
  registrationId: string
): Promise<DeleteRegistrationResult> {
  // 1. Prefer atomic PostgreSQL transaction RPC if deployed
  const { data: rpcData, error: rpcErr } = await supabase.rpc(
    'delete_registration_and_cleanup_participant',
    { p_registration_id: registrationId }
  );

  if (!rpcErr && rpcData && typeof rpcData === 'object') {
    const resObj = rpcData as {
      deleted?: boolean;
      participant_id?: string | null;
      participant_deleted?: boolean;
      pdf_path?: string | null;
    };
    if (resObj.pdf_path) {
      await removeStorageAttachments(supabase, [resObj.pdf_path]);
    }
    return {
      deleted: Boolean(resObj.deleted),
      participantId: resObj.participant_id ?? null,
      participantDeleted: Boolean(resObj.participant_deleted),
    };
  }

  if (rpcErr && !isMissingRpcError(rpcErr)) {
    throw rpcErr;
  }

  // 2. Safe server-side fallback when RPC function is not installed yet:
  //    Delete registration first, then delete participant ONLY if zero registrations still reference participant_id.
  const { data: existing, error: fetchErr } = await supabase
    .from('registrations')
    .select('id, participant_id, pdf_path')
    .eq('id', registrationId)
    .maybeSingle();

  if (fetchErr) throw fetchErr;
  if (!existing) {
    return { deleted: false, participantId: null, participantDeleted: false };
  }

  const participantId = existing.participant_id
    ? String(existing.participant_id)
    : null;

  const { error: delRegErr } = await supabase
    .from('registrations')
    .delete()
    .eq('id', registrationId);

  if (delRegErr) throw delRegErr;

  if (existing.pdf_path) {
    await removeStorageAttachments(supabase, [String(existing.pdf_path)]);
  }

  let participantDeleted = false;
  if (participantId) {
    const { data: remainingRefs, error: refErr } = await supabase
      .from('registrations')
      .select('id')
      .eq('participant_id', participantId)
      .limit(1);

    if (refErr) throw refErr;

    if (!remainingRefs || remainingRefs.length === 0) {
      const { error: delPartErr } = await supabase
        .from('participants')
        .delete()
        .eq('id', participantId);

      // If a concurrent insert referenced this participant in between check and delete,
      // PostgreSQL FK (23503) prevents deletion safely.
      if (delPartErr && (delPartErr as { code?: string }).code !== '23503') {
        throw delPartErr;
      }
      if (!delPartErr) {
        participantDeleted = true;
      }
    }
  }

  return {
    deleted: true,
    participantId,
    participantDeleted,
  };
}

export async function bulkDeleteRegistrationsWithParticipantCleanup(
  supabase: SupabaseClient,
  registrationIds: string[]
): Promise<BulkDeleteRegistrationsResult> {
  const uniqueIds = Array.from(
    new Set(registrationIds.map((id) => String(id).trim()).filter(Boolean))
  );
  if (uniqueIds.length === 0) {
    return { deletedCount: 0, deletedParticipantsCount: 0 };
  }

  // 1. Prefer atomic PostgreSQL transaction RPC if deployed
  const { data: rpcData, error: rpcErr } = await supabase.rpc(
    'delete_registrations_bulk_with_cleanup',
    { p_registration_ids: uniqueIds }
  );

  if (!rpcErr && rpcData && typeof rpcData === 'object') {
    const resObj = rpcData as {
      deleted_count?: number;
      deleted_participants_count?: number;
      pdf_paths?: unknown;
    };
    if (Array.isArray(resObj.pdf_paths)) {
      await removeStorageAttachments(
        supabase,
        resObj.pdf_paths.map((p) => String(p))
      );
    }
    return {
      deletedCount: Number(resObj.deleted_count || 0),
      deletedParticipantsCount: Number(resObj.deleted_participants_count || 0),
    };
  }

  if (rpcErr && !isMissingRpcError(rpcErr)) {
    throw rpcErr;
  }

  // 2. Safe server-side fallback:
  //    Fetch affected participant_ids & attachments, delete targeted registrations,
  //    then delete ONLY participant_ids with zero remaining references in `registrations`.
  const { data: targetRegs, error: fetchErr } = await supabase
    .from('registrations')
    .select('id, participant_id, pdf_path')
    .in('id', uniqueIds);

  if (fetchErr) throw fetchErr;
  const rows = (targetRegs || []) as Array<{
    id: string;
    participant_id: string | null;
    pdf_path: string | null;
  }>;

  if (rows.length === 0) {
    return { deletedCount: 0, deletedParticipantsCount: 0 };
  }

  const targetIdsToDelete = rows.map((r) => r.id);
  const affectedParticipantIds = Array.from(
    new Set(
      rows
        .map((r) => (r.participant_id ? String(r.participant_id) : ''))
        .filter(Boolean)
    )
  );
  const pdfPaths = rows
    .map((r) => (r.pdf_path ? String(r.pdf_path) : ''))
    .filter(Boolean);

  const { error: delRegsErr } = await supabase
    .from('registrations')
    .delete()
    .in('id', targetIdsToDelete);

  if (delRegsErr) throw delRegsErr;

  if (pdfPaths.length > 0) {
    await removeStorageAttachments(supabase, pdfPaths);
  }

  let deletedParticipantsCount = 0;
  if (affectedParticipantIds.length > 0) {
    const { data: stillReferenced, error: refErr } = await supabase
      .from('registrations')
      .select('participant_id')
      .in('participant_id', affectedParticipantIds);

    if (refErr) throw refErr;

    const referencedSet = new Set(
      (stillReferenced || [])
        .map((r) => (r.participant_id ? String(r.participant_id) : ''))
        .filter(Boolean)
    );

    const orphanedIds = affectedParticipantIds.filter(
      (pid) => !referencedSet.has(pid)
    );

    for (const orphanId of orphanedIds) {
      const { error: delPartErr } = await supabase
        .from('participants')
        .delete()
        .eq('id', orphanId);

      if (delPartErr) {
        if ((delPartErr as { code?: string }).code === '23503') {
          continue;
        }
        throw delPartErr;
      }
      deletedParticipantsCount += 1;
    }
  }

  return {
    deletedCount: rows.length,
    deletedParticipantsCount,
  };
}

export function isDemoParticipantRecord(participant: {
  participant_name?: string | null;
  parent_name?: string | null;
}): boolean {
  const child = String(participant.participant_name || '').trim().toLowerCase();
  const parent = String(participant.parent_name || '').trim().toLowerCase();
  const childLooksDemo =
    /^(test|verify|verification|demo)\b/.test(child) ||
    child.includes('demo registration');
  const parentLooksDemo =
    /^(test|verify|verification|demo)\b/.test(parent) ||
    /^parent [rfos]$/.test(parent);
  return childLooksDemo || parentLooksDemo;
}
