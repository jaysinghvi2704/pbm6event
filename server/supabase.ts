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

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function normalizeName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function formatCodeWithPrefix(idPrefix: string, seqNumber: number): string {
  const cleanPrefix = (idPrefix || 'PBM6').trim().toUpperCase();
  const padded = String(seqNumber).padStart(4, '0');
  return cleanPrefix.endsWith('-') ? `${cleanPrefix}${padded}` : `${cleanPrefix}-${padded}`;
}

export async function allocateEventRegistrationCode(
  supabase: SupabaseClient,
  eventId: string,
  idPrefix: string
): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const { data: counterRow, error: readErr } = await supabase
      .from('registration_counters')
      .select('event_id, last_number')
      .eq('event_id', eventId)
      .maybeSingle();

    if (readErr) {
      // Fallback if registration_counters is unavailable
      const { data: existingCodes } = await supabase
        .from('registrations')
        .select('registration_code')
        .eq('event_id', eventId);
      const nextNum = (existingCodes?.length || 0) + 1 + attempt;
      return formatCodeWithPrefix(idPrefix, nextNum);
    }

    if (!counterRow) {
      const { error: insertCounterErr } = await supabase
        .from('registration_counters')
        .insert({ event_id: eventId, last_number: 1 });
      if (!insertCounterErr) {
        return formatCodeWithPrefix(idPrefix, 1);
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
      return formatCodeWithPrefix(idPrefix, nextNumber);
    }
  }

  throw new Error('Could not allocate a unique registration ID. Please try again.');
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
