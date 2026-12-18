import express, { type NextFunction, type Request, type Response } from 'express';
import ExcelJS from 'exceljs';
import {
  bulkDeleteRegistrationsWithParticipantCleanup,
  buildParticipantIdentityKey,
  checkRequiredTables,
  createGlobalUniqueRegistration,
  deleteRegistrationWithParticipantCleanup,
  DUPLICATE_PARTICIPANT_ERROR_MESSAGE,
  getAuthSupabase,
  getServiceSupabase,
  getSupabaseConfigStatus,
  isAuthorizedAdminUser,
  isDemoParticipantRecord,
  isRegistrationPendingReview,
  normalizeMobileForIdentity,
  normalizePhoneDigits,
  REVIEW_REQUIRED_MESSAGE,
  STORAGE_BUCKET,
  verifyAdminRequest,
} from './supabase.ts';
import type {
  AdminStatistics,
  EventAgeCategory,
  EventQuestion,
  HistoricalDuplicateGroup,
  LatestRegistrationSummary,
  PaintingTheme,
  ParticipantRecord,
  PortalEvent,
  RegistrationRecord,
} from '../src/types/portal.ts';
import {
  calculateAgeOnEventDate,
  EVENT_DATES_DISPLAY,
  EVENT_VENUE_DISPLAY,
  formatEventDateWithWeekday,
  formatReadableDate,
  formatTime12h,
  parseIsoDate,
  validateIndianMobile,
} from '../src/utils/eligibility.ts';
import type { AppLanguage } from '../src/i18n/translations.ts';
import {
  getLocalizedCategoryName,
  getLocalizedEventHeadline,
  getLocalizedEventName,
  getLocalizedEventVenue,
  getLocalizedSecondaryHeadline,
} from '../src/i18n/eventContent.ts';

function getTodayIstIsoDate(now = new Date()): string {
  const istMs = now.getTime() + 5.5 * 60 * 60 * 1000;
  return new Date(istMs).toISOString().slice(0, 10);
}

function sanitizeSpreadsheetCell(value: unknown): string | number | boolean {
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  const text = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(text)) {
    return `'${text}`;
  }
  return text;
}

export const EVENT_EXPORT_HEADERS = [
  'Sr. No.',
  'Registration ID',
  'Participant Name',
  'Date of Birth',
  'Age Category',
  'Parent / Guardian Name',
  'Mobile Number',
  'Complete Address',
] as const;

export const EVENT_EXPORT_HEADERS_HI = [
  'क्र. सं.',
  'पंजीकरण आईडी',
  'प्रतिभागी का नाम',
  'जन्म तिथि',
  'आयु वर्ग',
  'माता-पिता / अभिभावक का नाम',
  'मोबाइल नंबर',
  'पूरा पता',
] as const;

export function parseRegistrationCodeNumber(code: string): number {
  const match = String(code || '').trim().match(/(\d+)(?!.*\d)/);
  return match ? Number.parseInt(match[1], 10) : Number.MAX_SAFE_INTEGER;
}

function estimateWrappedLines(text: string, charsPerLine: number): number {
  if (!text) return 1;
  return text
    .split(/\r?\n/)
    .reduce((acc, line) => acc + Math.max(1, Math.ceil(line.length / charsPerLine)), 0);
}

function makeUniqueSheetName(rawName: string, usedNames: Set<string>): string {
  const cleaned = rawName.replace(/[\\/*?:[\]]/g, '').trim() || 'Registrations';
  let candidate = cleaned.slice(0, 31);
  let counter = 2;
  while (usedNames.has(candidate.toLowerCase())) {
    const suffix = ` (${counter})`;
    candidate = `${cleaned.slice(0, Math.max(1, 31 - suffix.length))}${suffix}`;
    counter += 1;
  }
  usedNames.add(candidate.toLowerCase());
  return candidate;
}

export function addEventWorksheetToWorkbook(
  workbook: ExcelJS.Workbook,
  event: PortalEvent,
  registrations: RegistrationRecord[],
  participantMap: Map<string, ParticipantRecord>,
  usedSheetNames?: Set<string>,
  lang: AppLanguage = 'en'
): ExcelJS.Worksheet {
  const sheetNames = usedSheetNames || new Set<string>();
  const sheetName = makeUniqueSheetName(`${event.id_prefix}-${event.name}`, sheetNames);
  const sheet = workbook.addWorksheet(sheetName);

  const headers = lang === 'hi' ? EVENT_EXPORT_HEADERS_HI : EVENT_EXPORT_HEADERS;

  let eventHeading: string;
  if (lang === 'hi') {
    const localizedName = getLocalizedEventName(event, 'hi');
    const localizedSub =
      event.id === 'fancy_dress'
        ? getLocalizedEventHeadline(event, 'hi')
        : getLocalizedSecondaryHeadline(event, 'hi');
    eventHeading =
      localizedSub && localizedSub !== localizedName
        ? event.id === 'fancy_dress'
          ? `${localizedSub} – ${localizedName}`
          : `${localizedName} – ${localizedSub}`
        : localizedName;
  } else {
    eventHeading =
      event.subtitle && !event.name.toLowerCase().includes(event.subtitle.toLowerCase())
        ? `${event.name} – ${event.subtitle}`
        : event.name;
  }

  const timeDisplay = event.reporting_time
    ? lang === 'hi'
      ? `रिपोर्टिंग ${formatTime12h(event.reporting_time, 'hi')} · प्रारंभ ${formatTime12h(event.start_time, 'hi')}`
      : `Reporting ${formatTime12h(event.reporting_time, 'en')} · Starts ${formatTime12h(event.start_time, 'en')}`
    : lang === 'hi'
      ? `${formatTime12h(event.start_time, 'hi')} से`
      : `${formatTime12h(event.start_time, 'en')} onwards`;

  const localizedVenue = getLocalizedEventVenue(event, lang);
  const scheduleLine =
    lang === 'hi'
      ? `तिथि: ${formatEventDateWithWeekday(event.event_date, 'hi')}   |   समय: ${timeDisplay}   |   स्थान: ${localizedVenue}`
      : `Date: ${formatEventDateWithWeekday(event.event_date, 'en')}   |   Time: ${timeDisplay}   |   Venue: ${localizedVenue}`;

  // Row 1: Prominent Event Name Heading
  const titleRow = sheet.addRow([eventHeading]);
  sheet.mergeCells(1, 1, 1, headers.length);
  titleRow.height = 34;
  for (let col = 1; col <= headers.length; col += 1) {
    const cell = titleRow.getCell(col);
    cell.font = { name: 'Calibri', bold: true, size: 15, color: { argb: 'FF0F172A' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF94A3B8' } },
      left: col === 1 ? { style: 'thin', color: { argb: 'FF94A3B8' } } : undefined,
      right: col === headers.length ? { style: 'thin', color: { argb: 'FF94A3B8' } } : undefined,
    };
  }

  // Row 2: Event Date, Time & Venue
  const metaRow = sheet.addRow([scheduleLine]);
  sheet.mergeCells(2, 1, 2, headers.length);
  metaRow.height = 24;
  for (let col = 1; col <= headers.length; col += 1) {
    const cell = metaRow.getCell(col);
    cell.font = { name: 'Calibri', bold: false, size: 10.5, color: { argb: 'FF334155' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = {
      bottom: { style: 'thin', color: { argb: 'FF94A3B8' } },
      left: col === 1 ? { style: 'thin', color: { argb: 'FF94A3B8' } } : undefined,
      right: col === headers.length ? { style: 'thin', color: { argb: 'FF94A3B8' } } : undefined,
    };
  }

  // Row 3: Spacer row
  const spacerRow = sheet.addRow([]);
  spacerRow.height = 10;

  // Row 4: Exact 8 Table Headers
  const headerRow = sheet.addRow([...headers]);
  headerRow.height = 28;
  for (let col = 1; col <= headers.length; col += 1) {
    const cell = headerRow.getCell(col);
    const isCentered = col === 1 || col === 2 || col === 4 || col === 7;
    cell.font = { name: 'Calibri', bold: true, size: 11, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    cell.alignment = {
      horizontal: isCentered ? 'center' : 'left',
      vertical: 'middle',
      wrapText: true,
    };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF334155' } },
      left: { style: 'thin', color: { argb: 'FF334155' } },
      bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
      right: { style: 'thin', color: { argb: 'FF334155' } },
    };
  }

  const categoryNameMap = new Map(
    event.age_categories.map((c) => [c.category_code, getLocalizedCategoryName(c.category_name, lang)])
  );

  // Strict event isolation + ascending numerical sort by Registration ID
  const sortedRegistrations = registrations
    .filter((r) => r.event_id === event.id)
    .sort((a, b) => {
      const numA = parseRegistrationCodeNumber(a.registration_code);
      const numB = parseRegistrationCodeNumber(b.registration_code);
      if (numA !== numB) return numA - numB;
      const codeCmp = String(a.registration_code || '').localeCompare(
        String(b.registration_code || ''),
        undefined,
        { numeric: true, sensitivity: 'base' }
      );
      if (codeCmp !== 0) return codeCmp;
      return String(a.created_at || '').localeCompare(String(b.created_at || ''));
    });

  sortedRegistrations.forEach((r, idx) => {
    const part = participantMap.get(r.participant_id);
    const regIdText = String(sanitizeSpreadsheetCell(r.registration_code || ''));
    const participantNameText = String(sanitizeSpreadsheetCell(part?.participant_name || ''));
    const dobText = part?.dob ? formatReadableDate(part.dob, lang) : '';
    const categoryText = String(
      sanitizeSpreadsheetCell(
        categoryNameMap.get(r.category_code) ||
          getLocalizedCategoryName(r.category_code || '', lang)
      )
    );
    const parentNameText = String(sanitizeSpreadsheetCell(part?.parent_name || ''));
    const mobileText = String(sanitizeSpreadsheetCell(part?.mobile || ''));
    const addressText = String(sanitizeSpreadsheetCell(part?.address || ''));

    const dataRow = sheet.addRow([
      idx + 1,
      regIdText,
      participantNameText,
      dobText,
      categoryText,
      parentNameText,
      mobileText,
      addressText,
    ]);

    const maxLines = Math.max(
      estimateWrappedLines(participantNameText, 24),
      estimateWrappedLines(parentNameText, 22),
      estimateWrappedLines(addressText, 36)
    );
    dataRow.height = Math.max(24, maxLines * 16 + 8);

    const rowBg = idx % 2 === 1 ? 'FFF8FAFC' : 'FFFFFFFF';
    for (let col = 1; col <= EVENT_EXPORT_HEADERS.length; col += 1) {
      const cell = dataRow.getCell(col);
      const isCentered = col === 1 || col === 2 || col === 4 || col === 7;
      cell.font = {
        name: 'Calibri',
        size: 10.5,
        bold: col === 2,
        color: { argb: 'FF0F172A' },
      };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rowBg } };
      cell.alignment = {
        horizontal: isCentered ? 'center' : 'left',
        vertical: 'middle',
        wrapText: col === 3 || col === 5 || col === 6 || col === 8,
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      };

      if (col === 1) {
        cell.numFmt = '0';
      } else if (col === 2 || col === 4 || col === 7) {
        cell.numFmt = '@';
      }
    }
  });

  // Consistent column widths across all 4 exports
  const columnWidths = [10, 18, 28, 16, 22, 26, 18, 42];
  columnWidths.forEach((width, index) => {
    sheet.getColumn(index + 1).width = width;
  });

  // Freeze table header row (row 4) and enable column filters
  sheet.views = [{ state: 'frozen', ySplit: 4 }];
  sheet.autoFilter = {
    from: { row: 4, column: 1 },
    to: { row: Math.max(4, 4 + sortedRegistrations.length), column: EVENT_EXPORT_HEADERS.length },
  };
  sheet.pageSetup = {
    orientation: 'landscape',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
  };

  return sheet;
}

export async function buildEventExportWorkbook(
  event: PortalEvent,
  registrations: RegistrationRecord[],
  participantMap: Map<string, ParticipantRecord>,
  lang: AppLanguage = 'en'
): Promise<ExcelJS.Workbook> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Pushp Baal Mela 6.0 Committee';
  workbook.created = new Date();
  addEventWorksheetToWorkbook(workbook, event, registrations, participantMap, undefined, lang);
  return workbook;
}

export async function buildAllEventsExportWorkbook(
  events: PortalEvent[],
  registrations: RegistrationRecord[],
  participantMap: Map<string, ParticipantRecord>,
  lang: AppLanguage = 'en'
): Promise<ExcelJS.Workbook> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Pushp Baal Mela 6.0 Committee';
  workbook.created = new Date();
  const usedNames = new Set<string>();
  for (const event of events) {
    addEventWorksheetToWorkbook(workbook, event, registrations, participantMap, usedNames, lang);
  }
  return workbook;
}


function isMissingTableError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = String((err as { code?: string }).code || '');
  const msg = String((err as { message?: string }).message || '');
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('Could not find the table')
  );
}

function extractErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error) {
    return err.message || fallback;
  }
  if (err && typeof err === 'object') {
    const obj = err as { message?: unknown; code?: unknown };
    const msg = typeof obj.message === 'string' ? obj.message.trim() : '';
    const code = typeof obj.code === 'string' ? obj.code.trim() : '';
    if (msg) {
      if (code === '23505') return 'A registration record with these details already exists.';
      if (code === '23502' || code === '23514' || code === '428C9') {
        return `Registration data validation error (${code}): ${msg}`;
      }
      return msg;
    }
  }
  return fallback;
}

function formatConfigSetupError(config: ReturnType<typeof getSupabaseConfigStatus>): string {
  if (config.configIssues.length > 0) {
    return config.configIssues[0];
  }
  if (config.missingEnvVars.length > 0) {
    return `Missing server environment variable(s): ${config.missingEnvVars.join(', ')}.`;
  }
  return 'Supabase environment variables are not configured on the server.';
}

interface AdminRequest extends Request {
  adminEmail?: string;
}

async function requireAdmin(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const status = getSupabaseConfigStatus();
  if (!status.configured) {
    console.warn('[requireAdmin] Server missing/invalid Supabase env vars:', status.missingEnvVars, status.configIssues);
    res.status(503).json({
      error: formatConfigSetupError(status),
    });
    return;
  }

  const verified = await verifyAdminRequest(req.headers.authorization);
  if (!verified) {
    res.status(401).json({
      error: 'Unauthorized. Please sign in with the administrator account.',
    });
    return;
  }

  req.adminEmail = verified.user.email || '';
  next();
}

async function loadPortalEvents(
  supabase: ReturnType<typeof getServiceSupabase>,
  includeInactiveQuestions: boolean
): Promise<PortalEvent[]> {
  const [evtRes, ageRes, qRes, regRes, rulesRes] = await Promise.all([
    supabase.from('events').select('*').order('event_date', { ascending: true }),
    supabase.from('event_age_categories').select('*').order('id', { ascending: true }),
    supabase.from('event_questions').select('*').order('sort_order', { ascending: true }),
    supabase.from('registrations').select('event_id, status'),
    supabase.from('event_rules').select('*'),
  ]);

  if (evtRes.error) throw evtRes.error;
  if (ageRes.error) throw ageRes.error;
  if (qRes.error) throw qRes.error;

  const ageByEvent = new Map<string, EventAgeCategory[]>();
  for (const row of (ageRes.data || []) as EventAgeCategory[]) {
    const list = ageByEvent.get(row.event_id) || [];
    list.push(row);
    ageByEvent.set(row.event_id, list);
  }

  const questionsByEvent = new Map<string, EventQuestion[]>();
  for (const q of (qRes.data || []) as EventQuestion[]) {
    if (!includeInactiveQuestions && q.is_active === false) continue;
    const list = questionsByEvent.get(q.event_id) || [];
    list.push({
      ...q,
      options: q.options ?? [],
    });
    questionsByEvent.set(q.event_id, list);
  }

  const countMap = new Map<string, number>();
  for (const r of (regRes.data || []) as Array<{ event_id: string; status: string }>) {
    if (r.status === 'cancelled') continue;
    countMap.set(r.event_id, (countMap.get(r.event_id) || 0) + 1);
  }

  const rulesMap = new Map<string, string[]>();
  if (!rulesRes.error && Array.isArray(rulesRes.data)) {
    for (const row of rulesRes.data as Array<{ event_id: string; rules: unknown }>) {
      if (Array.isArray(row.rules)) {
        rulesMap.set(row.event_id, row.rules.map(String));
      }
    }
  }

  return ((evtRes.data || []) as Array<Record<string, unknown>>).map((ev) => {
    const id = String(ev.id || '');
    const rawCap =
      ev.capacity ?? ev.max_seats ?? ev.seat_limit ?? ev.max_participants ?? null;
    const parsedCap =
      rawCap !== null && rawCap !== undefined && Number(rawCap) > 0
        ? Number(rawCap)
        : null;

    const eventQuestions = questionsByEvent.get(id) || [];
    let performanceCategories: string[] | undefined;
    if (id === 'one_minute') {
      const perfQ = eventQuestions.find((q) => q.question_key === 'performance_type');
      if (perfQ && Array.isArray(perfQ.options) && perfQ.options.length > 0) {
        performanceCategories = perfQ.options.map((opt) =>
          String(opt).trim() === 'Other' ? 'Other creative performances' : String(opt)
        );
      } else {
        performanceCategories = [
          'Mono Acting',
          'Dialogue Delivery',
          'Dancing',
          'Singing',
          'Poem Recitation',
          'Other creative performances',
        ];
      }
    }

    let paintingThemes: PaintingTheme[] | undefined;
    if (id === 'rangotsav') {
      const themeQ = eventQuestions.find((q) => q.question_key === 'painting_theme');
      const topicQ = eventQuestions.find((q) => q.question_key === 'painting_topic');
      if (
        themeQ &&
        Array.isArray(themeQ.options) &&
        topicQ &&
        topicQ.options &&
        !Array.isArray(topicQ.options)
      ) {
        const topicMap = topicQ.options as Record<string, string[]>;
        paintingThemes = themeQ.options.map((t) => ({
          theme: String(t),
          topics: Array.isArray(topicMap[String(t)])
            ? topicMap[String(t)].map(String)
            : [],
        }));
      }
    }

    return {
      id,
      name: String(ev.name || ''),
      tagline:
        typeof ev.tagline === 'string' && ev.tagline.trim()
          ? ev.tagline.trim()
          : id === 'one_minute'
            ? 'A Stage to Shine, A Minute to Impress!'
            : id === 'rangotsav'
              ? 'Let little hands paint big dreams and welcome the New Year with colours, creativity and imagination!'
              : id === 'fancy_dress'
                ? 'LITTLE STARS, BIG TRANSFORMATIONS!'
                : id === 'smart_baby'
                  ? 'An adorable celebration of our little bundles of joy!'
                  : undefined,
      subtitle: String(ev.subtitle || ''),
      description:
        id === 'fancy_dress'
          ? 'Dress up as your favourite character, personality or any creative theme!\n\nParticipants can speak, introduce themselves or present a small act in accordance with their chosen costume.'
          : id === 'smart_baby'
            ? 'Dress up your little one in their cutest and most charming look!\n\n1. The baby will be invited on stage along with the mother.\n2. A lovely photograph will be clicked as the baby smiles and poses for the camera.\n3. If the baby is too young to walk or stand independently, the mother can comfortably carry the baby and help them smile for that perfect picture.\n4. Good music will play in the background to make the moment even more joyful.\n\nIMPORTANT NOTE:\nThis is a photo-based competition. No dialogue delivery, microphone or stage performance is required. Just come, smile and capture a beautiful moment!'
            : undefined,
      event_date: String(ev.event_date || '2027-01-09'),
      reporting_time: String(ev.reporting_time || ''),
      start_time: String(ev.start_time || ''),
      venue: String(ev.venue || EVENT_VENUE_DISPLAY),
      id_prefix: String(ev.id_prefix || id.slice(0, 3).toUpperCase()),
      registration_open: ev.registration_open !== false,
      capacity: parsedCap,
      performance_categories: performanceCategories,
      painting_themes: paintingThemes,
      created_at: ev.created_at ? String(ev.created_at) : undefined,
      age_categories: ageByEvent.get(id) || [],
      questions: eventQuestions,
      rules: rulesMap.get(id) ?? (Array.isArray(ev.rules) ? ev.rules.map(String) : []),
      registration_count: countMap.get(id) || 0,
    };
  });
}

const MANDATORY_PASS_RULE =
  'Participants must carry their Registration Pass with them on the day of the event.';

function computeSyncedEventRules(
  existingRules: string[],
  officialRules: string[],
  hasLegacyFormat: boolean
): string[] | null {
  if (existingRules.length === 0 || hasLegacyFormat) {
    return officialRules;
  }
  const hasPassRule = existingRules.some((r) =>
    r.toLowerCase().includes('carry their registration pass')
  );
  if (!hasPassRule) {
    return [...existingRules, MANDATORY_PASS_RULE];
  }
  return null;
}

async function syncOneMinuteOfficialConfig(): Promise<void> {
  const status = getSupabaseConfigStatus();
  if (!status.configured) return;

  try {
    const supabase = getServiceSupabase();
    const { data: ev, error: evErr } = await supabase
      .from('events')
      .select('*')
      .eq('id', 'one_minute')
      .maybeSingle();

    if (evErr || !ev) return;

    const rawSubtitle = String(ev.subtitle || '').trim();
    const rawVenue = String(ev.venue || '').trim();

    if (
      rawSubtitle === 'A Stage to Shine, A Minute to Impress!' ||
      rawVenue === 'Shree Devendra Dham, Udaipur' ||
      String(ev.event_date || '') !== '2027-01-10' ||
      String(ev.start_time || '') !== '10:15:00'
    ) {
      const { error: updErr } = await supabase
        .from('events')
        .update({
          name: 'One Minute Performance Competition',
          subtitle:
            'Calling all little stars! Get ready to showcase your talent, confidence and creativity in just ONE MINUTE!',
          event_date: '2027-01-10',
          start_time: '10:15:00',
          venue: 'Shree Devendra Dham, Udaipur, Rajasthan',
        })
        .eq('id', 'one_minute');

      if (updErr) {
        console.error('[syncOneMinuteOfficialConfig] events update failed:', updErr.message);
      }
    }

    const { data: ageCats } = await supabase
      .from('event_age_categories')
      .select('*')
      .eq('event_id', 'one_minute')
      .order('id', { ascending: true });

    if (Array.isArray(ageCats) && ageCats.length > 0) {
      const primaryCat = ageCats[0] as EventAgeCategory;
      if (
        primaryCat.category_name === 'Age 5–8 Years' ||
        primaryCat.dob_start !== '2019-01-10' ||
        primaryCat.dob_end !== '2021-01-09'
      ) {
        const nextCategoryName =
          primaryCat.category_name === 'Age 5–8 Years'
            ? '5 to 8 Years'
            : primaryCat.category_name || '5 to 8 Years';
        const { error: ageErr } = await supabase
          .from('event_age_categories')
          .update({
            category_name: nextCategoryName,
            dob_start: '2019-01-10',
            dob_end: '2021-01-09',
          })
          .eq('id', primaryCat.id);

        if (ageErr) {
          console.error('[syncOneMinuteOfficialConfig] age category update failed:', ageErr.message);
        }
      }
    }

    const officialRules = [
      'Pre-registration is compulsory.',
      'Limited seats are available. Registrations will be accepted on a First Come, First Served basis.',
      'No on-the-spot registration will be allowed.',
      'Registration is absolutely FREE.',
      'Every participant will receive a participation prize.',
      'A unique Registration Code will be provided after successful registration.',
      MANDATORY_PASS_RULE,
    ];

    const { data: ruleRow, error: ruleReadErr } = await supabase
      .from('event_rules')
      .select('rules')
      .eq('event_id', 'one_minute')
      .maybeSingle();

    if (!ruleReadErr) {
      const existingRules = Array.isArray(ruleRow?.rules)
        ? ruleRow.rules.map(String)
        : [];
      const hasLegacyFormat = existingRules.some(
        (r) =>
          r.includes('\u2060') ||
          r.includes('*First Come') ||
          r.includes('*FREE!*') ||
          r.includes('Limited seats available.')
      );
      const nextRules = computeSyncedEventRules(existingRules, officialRules, hasLegacyFormat);

      if (nextRules) {
        const { error: ruleWriteErr } = await supabase
          .from('event_rules')
          .upsert(
            {
              event_id: 'one_minute',
              rules: nextRules,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'event_id' }
          );

        if (ruleWriteErr) {
          console.error('[syncOneMinuteOfficialConfig] event_rules upsert failed:', ruleWriteErr.message);
        }
      }
    }
  } catch (err) {
    console.error('[syncOneMinuteOfficialConfig] unexpected error:', err);
  }
}

async function syncRangotsavOfficialConfig(): Promise<void> {
  const status = getSupabaseConfigStatus();
  if (!status.configured) return;

  try {
    const supabase = getServiceSupabase();
    const { data: ev, error: evErr } = await supabase
      .from('events')
      .select('*')
      .eq('id', 'rangotsav')
      .maybeSingle();

    if (evErr || !ev) return;

    const rawName = String(ev.name || '').trim();
    const rawSubtitle = String(ev.subtitle || '').trim();
    const rawVenue = String(ev.venue || '').trim();

    if (
      /[\u0900-\u097F]/.test(rawName) ||
      /[\u0900-\u097F]/.test(rawSubtitle) ||
      rawName === 'Rangotsav - Drawing & Painting Competition' ||
      rawVenue === 'Library & Readers Room, Shri Devendra Dham, Opposite Celebration Mall, Udaipur'
    ) {
      const { error: updErr } = await supabase
        .from('events')
        .update({
          name: 'Rangotsav – Drawing & Painting Competition',
          subtitle: 'Colours of Childhood, With the New Year!',
          event_date: '2027-01-09',
          reporting_time: '13:15:00',
          start_time: '13:30:00',
          venue: 'Library & Readers Room, Shri Devendra Dham, Opposite Celebration Mall, Udaipur.',
        })
        .eq('id', 'rangotsav');

      if (updErr) {
        console.error('[syncRangotsavOfficialConfig] events update failed:', updErr.message);
      }
    }

    const { data: ageCats } = await supabase
      .from('event_age_categories')
      .select('*')
      .eq('event_id', 'rangotsav')
      .order('id', { ascending: true });

    if (Array.isArray(ageCats)) {
      const junior = ageCats.find((c) => c.category_code === 'JUNIOR') as
        | EventAgeCategory
        | undefined;
      const senior = ageCats.find((c) => c.category_code === 'SENIOR') as
        | EventAgeCategory
        | undefined;

      if (
        junior &&
        (junior.category_name !== 'Junior Category (8–10 Years)' ||
          junior.dob_start !== '2016-01-10' ||
          junior.dob_end !== '2019-01-09')
      ) {
        await supabase
          .from('event_age_categories')
          .update({
            category_name: 'Junior Category (8–10 Years)',
            dob_start: '2016-01-10',
            dob_end: '2019-01-09',
          })
          .eq('id', junior.id);
      }

      if (
        senior &&
        (senior.category_name !== 'Senior Category (11–14 Years)' ||
          senior.dob_start !== '2012-01-10' ||
          senior.dob_end !== '2016-01-09')
      ) {
        await supabase
          .from('event_age_categories')
          .update({
            category_name: 'Senior Category (11–14 Years)',
            dob_start: '2012-01-10',
            dob_end: '2016-01-09',
          })
          .eq('id', senior.id);
      }
    }

    const officialRules = [
      'Drawing Sheet: A3-size drawing sheets (29.7 × 42 cm) will be provided to all participants at the venue.',
      'Colours: Participants must bring their own colouring materials (crayons, pencil colours, water colours, etc.).',
      'Participation Prize: Every participant will receive a participation prize.',
      'Age Proof: Participants must bring a photocopy of a document clearly mentioning their date of birth.',
      'Punctuality: Participants must report at 1:15 PM sharp.',
      'Final Decision: In case of any dispute, the decision of the Organising Team shall be final and binding.',
      MANDATORY_PASS_RULE,
    ];

    const { data: ruleRow, error: ruleReadErr } = await supabase
      .from('event_rules')
      .select('rules')
      .eq('event_id', 'rangotsav')
      .maybeSingle();

    if (!ruleReadErr) {
      const existingRules = Array.isArray(ruleRow?.rules)
        ? ruleRow.rules.map(String)
        : [];
      const hasLegacyFormat = existingRules.some(
        (r) => r.includes('\u2060') || r.includes(':  ')
      );
      const nextRules = computeSyncedEventRules(existingRules, officialRules, hasLegacyFormat);

      if (nextRules) {
        const { error: ruleWriteErr } = await supabase
          .from('event_rules')
          .upsert(
            {
              event_id: 'rangotsav',
              rules: nextRules,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'event_id' }
          );

        if (ruleWriteErr) {
          console.error('[syncRangotsavOfficialConfig] event_rules upsert failed:', ruleWriteErr.message);
        }
      }
    }
  } catch (err) {
    console.error('[syncRangotsavOfficialConfig] unexpected error:', err);
  }
}

async function syncFancyDressOfficialConfig(): Promise<void> {
  const status = getSupabaseConfigStatus();
  if (!status.configured) return;

  try {
    const supabase = getServiceSupabase();
    const { data: ev, error: evErr } = await supabase
      .from('events')
      .select('*')
      .eq('id', 'fancy_dress')
      .maybeSingle();

    if (evErr || !ev) return;

    const rawName = String(ev.name || '').trim();
    const rawSubtitle = String(ev.subtitle || '').trim();
    const rawVenue = String(ev.venue || '').trim();

    if (
      /[\u0900-\u097F]/.test(rawName) ||
      /[\u0900-\u097F]/.test(rawSubtitle) ||
      rawVenue === 'Shree Devendra Dham, Udaipur'
    ) {
      const { error: updErr } = await supabase
        .from('events')
        .update({
          name: 'Little Stars, Unique Avatars!',
          subtitle: 'Fancy Dress Competition',
          event_date: '2027-01-09',
          start_time: '15:15:00',
          venue: 'Shree Devendra Dham, Udaipur, Rajasthan.',
        })
        .eq('id', 'fancy_dress');

      if (updErr) {
        console.error('[syncFancyDressOfficialConfig] events update failed:', updErr.message);
      }
    }

    const { data: ageCats } = await supabase
      .from('event_age_categories')
      .select('*')
      .eq('event_id', 'fancy_dress')
      .order('id', { ascending: true });

    if (Array.isArray(ageCats) && ageCats.length > 0) {
      const primaryCat = ageCats[0] as EventAgeCategory;
      if (
        primaryCat.category_name === 'Age 3–5 Years' ||
        primaryCat.dob_start !== '2021-01-10' ||
        primaryCat.dob_end !== '2024-01-09'
      ) {
        const { error: ageErr } = await supabase
          .from('event_age_categories')
          .update({
            category_name: '3 to 5 Years',
            dob_start: '2021-01-10',
            dob_end: '2024-01-09',
          })
          .eq('id', primaryCat.id);

        if (ageErr) {
          console.error('[syncFancyDressOfficialConfig] age category update failed:', ageErr.message);
        }
      }
    }

    const officialRules = [
      'Pre-registration is compulsory.',
      'Limited seats are available. Registrations will be accepted on a First Come, First Served basis.',
      'No on-the-spot registration will be allowed.',
      'Registration is absolutely FREE.',
      'Every participant will receive a participation prize.',
      'A unique Registration Code will be provided after successful registration.',
      MANDATORY_PASS_RULE,
    ];

    const { data: ruleRow, error: ruleReadErr } = await supabase
      .from('event_rules')
      .select('rules')
      .eq('event_id', 'fancy_dress')
      .maybeSingle();

    if (!ruleReadErr) {
      const existingRules = Array.isArray(ruleRow?.rules)
        ? ruleRow.rules.map(String)
        : [];
      const hasLegacyFormat = existingRules.some(
        (r) =>
          r.includes('\u2060') ||
          r.includes('*First Come') ||
          r.includes('*FREE!*')
      );
      const nextRules = computeSyncedEventRules(existingRules, officialRules, hasLegacyFormat);

      if (nextRules) {
        const { error: ruleWriteErr } = await supabase
          .from('event_rules')
          .upsert(
            {
              event_id: 'fancy_dress',
              rules: nextRules,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'event_id' }
          );

        if (ruleWriteErr) {
          console.error('[syncFancyDressOfficialConfig] event_rules upsert failed:', ruleWriteErr.message);
        }
      }
    }
  } catch (err) {
    console.error('[syncFancyDressOfficialConfig] unexpected error:', err);
  }
}

async function syncSmartBabyOfficialConfig(): Promise<void> {
  const status = getSupabaseConfigStatus();
  if (!status.configured) return;

  try {
    const supabase = getServiceSupabase();
    const { data: ev, error: evErr } = await supabase
      .from('events')
      .select('*')
      .eq('id', 'smart_baby')
      .maybeSingle();

    if (evErr || !ev) return;

    const rawSubtitle = String(ev.subtitle || '').trim();
    const rawVenue = String(ev.venue || '').trim();

    if (
      rawSubtitle === 'Little Stars, Big Smiles!' ||
      rawVenue === 'Shree Devendra Dham, Udaipur'
    ) {
      const { error: updErr } = await supabase
        .from('events')
        .update({
          name: 'Smart Baby Photo Booth',
          subtitle: 'LITTLE STARS, BIG SMILES!',
          event_date: '2027-01-10',
          start_time: '14:15:00',
          venue: 'Shree Devendra Dham, Opposite Celebration Mall, Udaipur, Rajasthan.',
        })
        .eq('id', 'smart_baby');

      if (updErr) {
        console.error('[syncSmartBabyOfficialConfig] events update failed:', updErr.message);
      }
    }

    const { data: ageCats } = await supabase
      .from('event_age_categories')
      .select('*')
      .eq('event_id', 'smart_baby')
      .order('id', { ascending: true });

    if (Array.isArray(ageCats) && ageCats.length > 0) {
      const primaryCat = ageCats[0] as EventAgeCategory;
      if (
        primaryCat.category_name === 'Age 4 Months–3 Years' ||
        primaryCat.dob_start !== '2024-01-10' ||
        primaryCat.dob_end !== '2026-09-10'
      ) {
        const { error: ageErr } = await supabase
          .from('event_age_categories')
          .update({
            category_name: '4 Months to 3 Years',
            dob_start: '2024-01-10',
            dob_end: '2026-09-10',
          })
          .eq('id', primaryCat.id);

        if (ageErr) {
          console.error('[syncSmartBabyOfficialConfig] age category update failed:', ageErr.message);
        }
      }
    }

    const officialRules = [
      'Pre-registration is compulsory.',
      'Limited seats are available. Registrations will be accepted on a First Come, First Served basis.',
      'No on-the-spot registration will be allowed.',
      'Registration is absolutely FREE!',
      'Every participant will receive a participation prize.',
      'A unique Registration Code will be provided after successful registration.',
      MANDATORY_PASS_RULE,
    ];

    const { data: ruleRow, error: ruleReadErr } = await supabase
      .from('event_rules')
      .select('rules')
      .eq('event_id', 'smart_baby')
      .maybeSingle();

    if (!ruleReadErr) {
      const existingRules = Array.isArray(ruleRow?.rules)
        ? ruleRow.rules.map(String)
        : [];
      const hasLegacyFormat = existingRules.some(
        (r) =>
          r.includes('\u2060') ||
          r.includes('*First Come') ||
          r.includes('*FREE!*')
      );
      const nextRules = computeSyncedEventRules(existingRules, officialRules, hasLegacyFormat);

      if (nextRules) {
        const { error: ruleWriteErr } = await supabase
          .from('event_rules')
          .upsert(
            {
              event_id: 'smart_baby',
              rules: nextRules,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'event_id' }
          );

        if (ruleWriteErr) {
          console.error('[syncSmartBabyOfficialConfig] event_rules upsert failed:', ruleWriteErr.message);
        }
      }
    }
  } catch (err) {
    console.error('[syncSmartBabyOfficialConfig] unexpected error:', err);
  }
}

export async function syncOfficialEventConfigs(): Promise<void> {
  await syncOneMinuteOfficialConfig();
  await syncRangotsavOfficialConfig();
  await syncFancyDressOfficialConfig();
  await syncSmartBabyOfficialConfig();
}

export function createApiApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '8mb' }));

  const apiRouter = express.Router();

  apiRouter.get('/health', async (_req, res) => {
    const config = getSupabaseConfigStatus();
    if (!config.configured) {
      console.warn('[/api/health] Missing/invalid Supabase configuration:', config.missingEnvVars, config.configIssues);
      res.json({
        ok: true,
        configured: false,
        tablesReady: false,
        missingEnvVars: config.missingEnvVars,
        configIssues: config.configIssues,
        diagnostics: {
          hasUrl: config.hasUrl,
          hasAnonKey: config.hasAnonKey,
          hasServiceRoleKey: config.hasServiceRoleKey,
        },
        missingTables: [
          'events',
          'event_age_categories',
          'event_questions',
          'participants',
          'registrations',
        ],
        error: formatConfigSetupError(config),
      });
      return;
    }

    try {
      const supabase = getServiceSupabase();
      const tableCheck = await checkRequiredTables(supabase);
      if (!tableCheck.tablesReady && tableCheck.error) {
        console.error('[/api/health] Supabase table check error:', tableCheck.error);
      }
      res.json({
        ok: tableCheck.tablesReady || !tableCheck.error,
        configured: true,
        diagnostics: {
          hasUrl: config.hasUrl,
          hasAnonKey: config.hasAnonKey,
          hasServiceRoleKey: config.hasServiceRoleKey,
        },
        ...tableCheck,
      });
    } catch (err) {
      console.error('[/api/health] Supabase connection failed:', err);
      res.status(500).json({
        ok: false,
        configured: true,
        tablesReady: false,
        diagnostics: {
          hasUrl: config.hasUrl,
          hasAnonKey: config.hasAnonKey,
          hasServiceRoleKey: config.hasServiceRoleKey,
        },
        error: extractErrorMessage(err, 'Supabase connection error.'),
      });
    }
  });

  // Public Portal Bootstrap
  apiRouter.get('/portal', async (_req, res) => {
    const config = getSupabaseConfigStatus();
    if (!config.configured) {
      console.warn('[/api/portal] Missing/invalid Supabase configuration:', config.missingEnvVars, config.configIssues);
      res.json({
        configured: false,
        tablesReady: false,
        missingEnvVars: config.missingEnvVars,
        diagnostics: {
          hasUrl: config.hasUrl,
          hasAnonKey: config.hasAnonKey,
          hasServiceRoleKey: config.hasServiceRoleKey,
        },
        missingTables: [
          'events',
          'event_age_categories',
          'event_questions',
          'participants',
          'registrations',
        ],
        events: [],
        setupError: formatConfigSetupError(config),
      });
      return;
    }

    try {
      const supabase = getServiceSupabase();
      const tableCheck = await checkRequiredTables(supabase);
      if (!tableCheck.tablesReady) {
        console.error('[/api/portal] Tables not ready:', tableCheck.missingTables, tableCheck.error);
        res.json({
          configured: true,
          tablesReady: false,
          missingTables: tableCheck.missingTables,
          diagnostics: {
            hasUrl: config.hasUrl,
            hasAnonKey: config.hasAnonKey,
            hasServiceRoleKey: config.hasServiceRoleKey,
          },
          events: [],
          setupError: tableCheck.error || 'Required Supabase tables were not found.',
        });
        return;
      }

      const events = await loadPortalEvents(supabase, false);
      res.json({
        configured: true,
        tablesReady: true,
        missingTables: [],
        diagnostics: {
          hasUrl: config.hasUrl,
          hasAnonKey: config.hasAnonKey,
          hasServiceRoleKey: config.hasServiceRoleKey,
        },
        events,
      });
    } catch (err) {
      console.error('[/api/portal] Failed to load portal data:', err);
      res.status(500).json({
        configured: true,
        tablesReady: false,
        missingTables: [],
        diagnostics: {
          hasUrl: config.hasUrl,
          hasAnonKey: config.hasAnonKey,
          hasServiceRoleKey: config.hasServiceRoleKey,
        },
        events: [],
        setupError: extractErrorMessage(err, 'Failed to connect to Supabase database.'),
      });
    }
  });

  // Public Receipt Lookup (Registration ID + Parent Mobile)
  apiRouter.get('/registrations/lookup', async (req, res) => {
    const code = String(req.query.code || '').trim().toUpperCase();
    const phone = normalizePhoneDigits(String(req.query.phone || ''));

    if (!code || phone.length < 8) {
      res.status(400).json({
        error: 'Please enter both a valid Registration ID and parent mobile number.',
      });
      return;
    }

    const config = getSupabaseConfigStatus();
    if (!config.configured) {
      res.status(503).json({ error: formatConfigSetupError(config) });
      return;
    }

    try {
      const supabase = getServiceSupabase();
      const { data: reg, error: regErr } = await supabase
        .from('registrations')
        .select('*')
        .eq('registration_code', code)
        .maybeSingle();

      if (regErr) throw regErr;
      if (!reg) {
        res.status(404).json({ error: 'No registration found with that ID and mobile number.' });
        return;
      }

      const { data: participant, error: partErr } = await supabase
        .from('participants')
        .select('*')
        .eq('id', reg.participant_id)
        .single();

      if (partErr || !participant) {
        res.status(404).json({ error: 'Participant record not found.' });
        return;
      }

      const storedMobile = normalizeMobileForIdentity(String(participant.mobile || ''));
      const queryMobile = normalizeMobileForIdentity(phone);
      if (!storedMobile || storedMobile !== queryMobile) {
        res.status(404).json({ error: 'No registration found with that ID and mobile number.' });
        return;
      }

      if (isRegistrationPendingReview(reg)) {
        res.status(403).json({
          flaggedForReview: true,
          error: REVIEW_REQUIRED_MESSAGE,
        });
        return;
      }

      const allEvents = await loadPortalEvents(supabase, false);
      const event = allEvents.find((e) => e.id === reg.event_id) || null;
      const ageCategory =
        event?.age_categories.find((c) => c.category_code === reg.category_code) || null;

      res.json({
        registration: reg,
        participant,
        event,
        ageCategory,
      });
    } catch (err) {
      console.error('[GET /api/registrations/lookup] failed:', err);
      res.status(500).json({
        error: extractErrorMessage(err, 'Lookup failed.'),
      });
    }
  });

  // Public Registration Submission
  apiRouter.post('/registrations', async (req, res) => {
    const config = getSupabaseConfigStatus();
    if (!config.configured) {
      res.status(503).json({
        error: formatConfigSetupError(config),
      });
      return;
    }

    try {
      const body = req.body || {};
      const eventId = String(body.event_id || '').trim();
      const participantName = String(body.participant_name || '').trim();
      const dob = String(body.dob || '').trim();
      const parentName = String(body.parent_name || '').trim();
      const mobile = String(body.mobile || '').trim();
      const address = String(body.address || '').trim();

      if (!eventId || !/^[a-z0-9_-]{2,64}$/i.test(eventId)) {
        res.status(400).json({ error: 'Invalid event selected.' });
        return;
      }
      if (participantName.length < 2 || participantName.length > 120) {
        res.status(400).json({ error: 'Please enter the child’s full name.' });
        return;
      }
      if (!parseIsoDate(dob)) {
        res.status(400).json({ error: 'Please provide a valid date of birth.' });
        return;
      }
      if (parentName.length < 2 || parentName.length > 120) {
        res.status(400).json({ error: 'Please enter the parent or guardian’s full name.' });
        return;
      }
      const mobileCheck = validateIndianMobile(mobile, 'en');
      if (!mobileCheck.valid) {
        res.status(400).json({ error: mobileCheck.error || 'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.' });
        return;
      }

      const supabase = getServiceSupabase();
      const allEvents = await loadPortalEvents(supabase, false);
      const event = allEvents.find((e) => e.id === eventId);

      if (!event) {
        res.status(404).json({ error: 'Selected event does not exist.' });
        return;
      }

      if (!event.registration_open) {
        res.status(403).json({
          error: `Registrations for "${event.name}" are currently closed by the organising committee.`,
        });
        return;
      }

      if (
        typeof event.capacity === 'number' &&
        event.capacity > 0 &&
        event.registration_count >= event.capacity
      ) {
        res.status(409).json({
          error: `All ${event.capacity} seats for "${event.name}" have been filled (First Come, First Served).`,
        });
        return;
      }

      // Verify DOB eligibility against event_age_categories
      const ageCalc = calculateAgeOnEventDate(dob);
      if (!ageCalc || !ageCalc.isValidChildDob) {
        res.status(400).json({
          error: ageCalc?.validationMessage || 'Invalid date of birth.',
        });
        return;
      }

      const ageCats = event.age_categories || [];
      let matchingCategory: EventAgeCategory | null = null;
      if (ageCats.length > 0) {
        matchingCategory =
          ageCats.find((c) => dob >= c.dob_start && dob <= c.dob_end) || null;
        if (!matchingCategory) {
          res.status(400).json({
            error: `Participant DOB (${dob}) does not fall within the eligible date range for "${event.name}".`,
          });
          return;
        }
      }

      const globalRegResult = await createGlobalUniqueRegistration(supabase, {
        eventId,
        idPrefix: event.id_prefix,
        categoryCode: matchingCategory?.category_code || 'GENERAL',
        participantName,
        dob,
        parentName,
        mobile: mobileCheck.normalized,
        address,
      });

      if (globalRegResult.outcome === 'duplicate') {
        res.status(409).json({
          code: 'DUPLICATE_PARTICIPANT',
          error: DUPLICATE_PARTICIPANT_ERROR_MESSAGE,
        });
        return;
      }

      if (globalRegResult.outcome === 'review_required') {
        res.status(202).json({
          flaggedForReview: true,
          code: 'REVIEW_REQUIRED',
          message: REVIEW_REQUIRED_MESSAGE,
        });
        return;
      }

      res.status(201).json({
        registration: globalRegResult.registration,
        participant: globalRegResult.participant,
        event,
        ageCategory: matchingCategory,
      });
    } catch (err) {
      console.error('[POST /api/registrations] failed:', err);
      res.status(500).json({
        error: extractErrorMessage(err, 'Registration submission failed.'),
      });
    }
  });

  // =========================================================================
  // PRIVATE ADMIN AUTHENTICATION & MANAGEMENT ROUTES
  // =========================================================================

  apiRouter.post('/admin/login', async (req, res) => {
    const config = getSupabaseConfigStatus();
    if (!config.configured) {
      res.status(503).json({
        error: formatConfigSetupError(config),
      });
      return;
    }

    const email = String(req.body?.email || '').trim();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      res.status(400).json({ error: 'Administrator email and password are required.' });
      return;
    }

    try {
      const authSupabase = getAuthSupabase();
      const { data, error } = await authSupabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.session || !data.user) {
        res.status(401).json({ error: error?.message || 'Invalid administrator credentials.' });
        return;
      }

      const serviceClient = getServiceSupabase();
      const allowed = await isAuthorizedAdminUser(serviceClient, data.user);
      if (!allowed) {
        res.status(403).json({ error: 'This account is not authorized for the administrator portal.' });
        return;
      }

      res.json({
        accessToken: data.session.access_token,
        expiresAt: data.session.expires_at,
        user: {
          id: data.user.id,
          email: data.user.email,
        },
      });
    } catch (err) {
      console.error('[POST /api/admin/login] failed:', err);
      res.status(500).json({
        error: extractErrorMessage(err, 'Administrator sign-in failed.'),
      });
    }
  });

  apiRouter.get('/admin/overview', requireAdmin, async (req: AdminRequest, res) => {
    try {
      const supabase = getServiceSupabase();
      const tableCheck = await checkRequiredTables(supabase);
      if (!tableCheck.tablesReady) {
        res.json({
          tablesReady: false,
          missingTables: tableCheck.missingTables,
          events: [],
          registrations: [],
          statistics: null,
          hasAdminEmailRestriction: getSupabaseConfigStatus().hasAdminEmailRestriction,
          adminEmail: req.adminEmail,
        });
        return;
      }

      const [events, regRes, partRes, rulesCheck] = await Promise.all([
        loadPortalEvents(supabase, true),
        supabase.from('registrations').select('*').order('created_at', { ascending: false }),
        supabase.from('participants').select('*'),
        supabase.from('event_rules').select('event_id').limit(1),
      ]);

      if (regRes.error) throw regRes.error;
      if (partRes.error) throw partRes.error;

      const participantMap = new Map<string, ParticipantRecord>();
      for (const p of (partRes.data || []) as ParticipantRecord[]) {
        participantMap.set(p.id, p);
      }

      const eventMap = new Map<string, PortalEvent>();
      for (const e of events) {
        eventMap.set(e.id, e);
      }

      const registrations: RegistrationRecord[] = (
        (regRes.data || []) as RegistrationRecord[]
      ).map((r) => {
        const ev = eventMap.get(r.event_id);
        const cat = ev?.age_categories.find((c) => c.category_code === r.category_code);
        return {
          ...r,
          participant: participantMap.get(r.participant_id),
          category_name: cat?.category_name || r.category_code,
        };
      });

      const todayIst = getTodayIstIsoDate();
      let confirmedCount = 0;
      let cancelledCount = 0;
      let checkedInCount = 0;
      let registrationsToday = 0;
      let day1Count = 0;
      let day2Count = 0;

      const byEventCatCount = new Map<string, number>();
      const dayWiseMap = new Map<string, number>();
      for (const ev of events) {
        if (ev.event_date && !dayWiseMap.has(ev.event_date)) {
          dayWiseMap.set(ev.event_date, 0);
        }
      }

      for (const r of registrations) {
        if (r.status === 'cancelled') {
          cancelledCount += 1;
          continue;
        }
        if (r.status === 'checked_in') checkedInCount += 1;
        else confirmedCount += 1;

        const createdIst = new Date(
          new Date(r.created_at).getTime() + 5.5 * 60 * 60 * 1000
        )
          .toISOString()
          .slice(0, 10);
        if (createdIst === todayIst) {
          registrationsToday += 1;
        }

        const ev = eventMap.get(r.event_id);
        if (ev?.event_date) {
          dayWiseMap.set(ev.event_date, (dayWiseMap.get(ev.event_date) || 0) + 1);
          if (ev.event_date === '2027-01-09') day1Count += 1;
          else if (ev.event_date === '2027-01-10') day2Count += 1;
        }

        const key = `${r.event_id}::${r.category_code}`;
        byEventCatCount.set(key, (byEventCatCount.get(key) || 0) + 1);
      }

      const dayWiseCounts = Array.from(dayWiseMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([eventDate, count]) => ({
          eventDate,
          label: formatEventDateWithWeekday(eventDate),
          count,
        }));

      const latestRegistrations: LatestRegistrationSummary[] = registrations
        .slice(0, 8)
        .map((r) => {
          const ev = eventMap.get(r.event_id);
          return {
            id: r.id,
            registrationCode: r.registration_code,
            participantName: r.participant?.participant_name || 'Participant',
            parentName: r.participant?.parent_name || '—',
            mobile: r.participant?.mobile || '—',
            eventId: r.event_id,
            eventName: ev?.name || r.event_id,
            categoryName: r.category_name || r.category_code,
            eventDate: ev?.event_date || '',
            status: r.status,
            createdAt: r.created_at,
          };
        });

      const pendingReviewCount = registrations.filter((r) =>
        isRegistrationPendingReview(r)
      ).length;

      const statistics: AdminStatistics = {
        totalRegistrations: registrations.length,
        confirmedRegistrations: confirmedCount,
        cancelledRegistrations: cancelledCount,
        checkedInRegistrations: checkedInCount,
        pendingReviewRegistrations: pendingReviewCount,
        registrationsToday,
        totalEvents: events.length,
        openEvents: events.filter((e) => e.registration_open).length,
        closedEvents: events.filter((e) => !e.registration_open).length,
        day1Count,
        day2Count,
        dayWiseCounts,
        latestRegistrations,
        byEvent: events.map((ev) => ({
          eventId: ev.id,
          idPrefix: ev.id_prefix,
          eventName: ev.name,
          eventDate: ev.event_date,
          isOpen: ev.registration_open,
          count: ev.registration_count,
          categories: ev.age_categories.map((c) => ({
            categoryCode: c.category_code,
            categoryName: c.category_name,
            count: byEventCatCount.get(`${ev.id}::${c.category_code}`) || 0,
          })),
        })),
      };

      // Non-destructively report any historical duplicate or child+parent match groups (including cancelled)
      const duplicateGroupsMap = new Map<
        string,
        {
          participantName: string;
          parentName: string;
          mobile: string;
          entries: HistoricalDuplicateGroup['entries'];
        }
      >();

      for (const r of registrations) {
        if (!r.participant) continue;
        const identity = buildParticipantIdentityKey(r.participant);
        const groupKey = identity.childParentLockKey;
        const existingGroup = duplicateGroupsMap.get(groupKey);
        const ev = eventMap.get(r.event_id);
        const entry = {
          registrationId: r.id,
          registrationCode: r.registration_code,
          eventId: r.event_id,
          eventName: ev?.name || r.event_id,
          createdAt: r.created_at,
        };
        if (existingGroup) {
          existingGroup.entries.push(entry);
        } else {
          duplicateGroupsMap.set(groupKey, {
            participantName: r.participant.participant_name,
            parentName: r.participant.parent_name,
            mobile: r.participant.mobile,
            entries: [entry],
          });
        }
      }

      const historicalDuplicates: HistoricalDuplicateGroup[] = Array.from(
        duplicateGroupsMap.entries()
      )
        .filter(([, group]) => group.entries.length > 1)
        .map(([identityKey, group]) => ({
          identityKey,
          participantName: group.participantName,
          parentName: group.parentName,
          mobile: group.mobile,
          entries: group.entries,
        }));

      res.json({
        tablesReady: true,
        missingTables: [],
        rulesTableReady: !rulesCheck.error || !isMissingTableError(rulesCheck.error),
        events,
        registrations,
        statistics,
        historicalDuplicates,
        hasAdminEmailRestriction: getSupabaseConfigStatus().hasAdminEmailRestriction,
        adminEmail: req.adminEmail,
      });
    } catch (err) {
      console.error('[GET /api/admin/overview] failed:', err);
      res.status(500).json({
        error: extractErrorMessage(err, 'Failed to load admin overview.'),
      });
    }
  });

  // Admin: Update Event details & optional rules
  apiRouter.put('/admin/events/:id', requireAdmin, async (req, res) => {
    const id = req.params.id;
    try {
      const b = req.body || {};
      const name = String(b.name || '').trim();
      if (!name) {
        res.status(400).json({ error: 'Event name is required.' });
        return;
      }

      const supabase = getServiceSupabase();
      const { data, error } = await supabase
        .from('events')
        .update({
          name,
          subtitle: String(b.subtitle || '').trim(),
          event_date: String(b.event_date || '2027-01-09').trim(),
          reporting_time: String(b.reporting_time || '').trim() || null,
          start_time: String(b.start_time || '').trim() || null,
          venue: String(b.venue || '').trim(),
          id_prefix: String(b.id_prefix || '').trim().toUpperCase(),
          registration_open: Boolean(b.registration_open),
        })
        .eq('id', id)
        .select('*')
        .single();

      if (error) throw error;

      // Save rules into optional event_rules table if provided
      if (Array.isArray(b.rules)) {
        const cleanRules = b.rules
          .map((r: unknown) => String(r ?? '').replace(/\r\n/g, '\n').trim())
          .filter(Boolean);
        const { error: rulesErr } = await supabase
          .from('event_rules')
          .upsert(
            { event_id: id, rules: cleanRules, updated_at: new Date().toISOString() },
            { onConflict: 'event_id' }
          );

        if (rulesErr && !isMissingTableError(rulesErr)) {
          throw rulesErr;
        }
        if (rulesErr && isMissingTableError(rulesErr) && cleanRules.length > 0) {
          res.status(400).json({
            error:
              'To save rules, please run the optional non-destructive SQL snippet in the Database Setup tab to create the event_rules table.',
          });
          return;
        }
      }

      res.json({ event: data });
    } catch (err) {
      console.error('[PUT /api/admin/events/:id] failed:', err);
      res.status(500).json({
        error: extractErrorMessage(err, 'Failed to update event.'),
      });
    }
  });

  // Admin: Update Event Rules & Guidelines (add, edit, delete, reorder)
  apiRouter.put('/admin/events/:eventId/rules', requireAdmin, async (req, res) => {
    const eventId = String(req.params.eventId || '').trim();
    try {
      const b = req.body || {};
      if (!Array.isArray(b.rules)) {
        res.status(400).json({ error: 'Rules must be provided as an ordered list.' });
        return;
      }

      const cleanRules = b.rules
        .map((r: unknown) => String(r ?? '').replace(/\r\n/g, '\n').trim())
        .filter(Boolean);

      const supabase = getServiceSupabase();
      const { data: existingEvent, error: evtErr } = await supabase
        .from('events')
        .select('id')
        .eq('id', eventId)
        .maybeSingle();

      if (evtErr) throw evtErr;
      if (!existingEvent) {
        res.status(404).json({ error: 'Event not found.' });
        return;
      }

      const { error: rulesErr } = await supabase
        .from('event_rules')
        .upsert(
          { event_id: eventId, rules: cleanRules, updated_at: new Date().toISOString() },
          { onConflict: 'event_id' }
        );

      if (rulesErr) {
        if (isMissingTableError(rulesErr)) {
          const { error: colErr } = await supabase
            .from('events')
            .update({ rules: cleanRules })
            .eq('id', eventId);

          if (!colErr) {
            res.json({ event_id: eventId, rules: cleanRules });
            return;
          }

          res.status(400).json({
            error:
              'To save rules, please run the non-destructive SQL snippet in the Database Setup tab to create the event_rules table.',
          });
          return;
        }
        throw rulesErr;
      }

      res.json({ event_id: eventId, rules: cleanRules });
    } catch (err) {
      console.error('[PUT /api/admin/events/:eventId/rules] failed:', err);
      res.status(500).json({
        error: extractErrorMessage(err, 'Failed to save event rules.'),
      });
    }
  });

  apiRouter.patch('/admin/events/:id/toggle', requireAdmin, async (req, res) => {
    const id = req.params.id;
    try {
      const isOpen = Boolean(req.body?.registration_open);
      const supabase = getServiceSupabase();
      const { data, error } = await supabase
        .from('events')
        .update({ registration_open: isOpen })
        .eq('id', id)
        .select('*')
        .single();

      if (error) throw error;
      res.json({ event: data });
    } catch (err) {
      console.error('[PATCH /api/admin/events/:id/toggle] failed:', err);
      res.status(500).json({
        error: extractErrorMessage(err, 'Failed to toggle event status.'),
      });
    }
  });

  // Admin: Event Age Categories CRUD
  apiRouter.post('/admin/events/:eventId/age-categories', requireAdmin, async (req, res) => {
    const eventId = req.params.eventId;
    try {
      const b = req.body || {};
      const categoryCode = String(b.category_code || '').trim().toUpperCase();
      const categoryName = String(b.category_name || '').trim();
      const dobStart = String(b.dob_start || '').trim();
      const dobEnd = String(b.dob_end || '').trim();

      if (!categoryCode || !categoryName || !parseIsoDate(dobStart) || !parseIsoDate(dobEnd)) {
        res.status(400).json({
          error: 'Category code, name, and valid DOB start/end dates are required.',
        });
        return;
      }

      const supabase = getServiceSupabase();
      const { data, error } = await supabase
        .from('event_age_categories')
        .insert({
          event_id: eventId,
          category_code: categoryCode,
          category_name: categoryName,
          dob_start: dobStart,
          dob_end: dobEnd,
        })
        .select('*')
        .single();

      if (error) throw error;
      res.status(201).json({ ageCategory: data });
    } catch (err) {
      console.error('[POST /api/admin/events/:eventId/age-categories] failed:', err);
      res.status(500).json({
        error: extractErrorMessage(err, 'Failed to create age category.'),
      });
    }
  });

  apiRouter.put('/admin/age-categories/:id', requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid age category ID.' });
      return;
    }

    try {
      const b = req.body || {};
      const supabase = getServiceSupabase();
      const { data, error } = await supabase
        .from('event_age_categories')
        .update({
          category_code: String(b.category_code || '').trim().toUpperCase(),
          category_name: String(b.category_name || '').trim(),
          dob_start: String(b.dob_start || '').trim(),
          dob_end: String(b.dob_end || '').trim(),
        })
        .eq('id', id)
        .select('*')
        .single();

      if (error) throw error;
      res.json({ ageCategory: data });
    } catch (err) {
      console.error('[PUT /api/admin/age-categories/:id] failed:', err);
      res.status(500).json({
        error: extractErrorMessage(err, 'Failed to update age category.'),
      });
    }
  });

  apiRouter.delete('/admin/age-categories/:id', requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid age category ID.' });
      return;
    }

    try {
      const supabase = getServiceSupabase();
      const { error } = await supabase
        .from('event_age_categories')
        .delete()
        .eq('id', id);
      if (error) throw error;
      res.json({ deleted: true });
    } catch (err) {
      console.error('[DELETE /api/admin/age-categories/:id] failed:', err);
      res.status(500).json({
        error: extractErrorMessage(err, 'Failed to delete age category.'),
      });
    }
  });

  // Admin: Event-Specific Questions CRUD
  apiRouter.post('/admin/events/:eventId/questions', requireAdmin, async (req, res) => {
    const eventId = req.params.eventId;
    try {
      const b = req.body || {};
      const label = String(b.label || '').trim();
      const questionKey =
        String(b.question_key || '')
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9_]+/g, '_') ||
        label
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_|_$/g, '')
          .slice(0, 40);
      const fieldType = String(b.field_type || 'text').trim();
      const allowedTypes = [
        'text',
        'textarea',
        'select',
        'dependent_select',
        'number',
        'checkbox',
      ];

      if (!label || !questionKey) {
        res.status(400).json({ error: 'Question label is required.' });
        return;
      }
      if (!allowedTypes.includes(fieldType)) {
        res.status(400).json({ error: 'Invalid question field type.' });
        return;
      }

      const options = Array.isArray(b.options)
        ? b.options.map((o: unknown) => String(o).trim()).filter(Boolean)
        : [];

      const supabase = getServiceSupabase();
      const { data, error } = await supabase
        .from('event_questions')
        .insert({
          event_id: eventId,
          question_key: questionKey,
          label,
          field_type: fieldType,
          options,
          required: Boolean(b.required),
          sort_order: Number(b.sort_order ?? 0),
          is_active: b.is_active !== false,
        })
        .select('*')
        .single();

      if (error) throw error;
      res.status(201).json({ question: data });
    } catch (err) {
      console.error('[POST /api/admin/events/:eventId/questions] failed:', err);
      res.status(500).json({
        error: extractErrorMessage(err, 'Failed to create question.'),
      });
    }
  });

  apiRouter.put('/admin/questions/:id', requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid question ID.' });
      return;
    }

    try {
      const b = req.body || {};
      const label = String(b.label || '').trim();
      if (!label) {
        res.status(400).json({ error: 'Question label is required.' });
        return;
      }

      const options = Array.isArray(b.options)
        ? b.options.map((o: unknown) => String(o).trim()).filter(Boolean)
        : b.options && typeof b.options === 'object'
          ? b.options
          : [];

      const supabase = getServiceSupabase();
      const { data, error } = await supabase
        .from('event_questions')
        .update({
          label,
          field_type: String(b.field_type || 'text').trim(),
          options,
          required: Boolean(b.required),
          sort_order: Number(b.sort_order ?? 0),
          is_active: b.is_active !== false,
        })
        .eq('id', id)
        .select('*')
        .single();

      if (error) throw error;
      res.json({ question: data });
    } catch (err) {
      console.error('[PUT /api/admin/questions/:id] failed:', err);
      res.status(500).json({
        error: extractErrorMessage(err, 'Failed to update question.'),
      });
    }
  });

  apiRouter.delete('/admin/questions/:id', requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid question ID.' });
      return;
    }

    try {
      const supabase = getServiceSupabase();
      const { error } = await supabase.from('event_questions').delete().eq('id', id);
      if (error) throw error;
      res.json({ deleted: true });
    } catch (err) {
      console.error('[DELETE /api/admin/questions/:id] failed:', err);
      res.status(500).json({
        error: extractErrorMessage(err, 'Failed to delete question.'),
      });
    }
  });

  // Admin: Registrations Edit / Delete / Attachment Signed URL
  apiRouter.patch('/admin/registrations/:id', requireAdmin, async (req, res) => {
    const id = req.params.id;
    try {
      const b = req.body || {};
      const supabase = getServiceSupabase();

      const { data: existingReg, error: fetchErr } = await supabase
        .from('registrations')
        .select('*')
        .eq('id', id)
        .single();

      if (fetchErr || !existingReg) {
        res.status(404).json({ error: 'Registration not found.' });
        return;
      }

      // Validate & update participant fields if provided
      const partUpdates: Record<string, unknown> = {};
      if (b.participant_name !== undefined) {
        const cleanName = String(b.participant_name).trim();
        if (cleanName.length < 2 || cleanName.length > 120) {
          res.status(400).json({ error: 'Participant full name must be between 2 and 120 characters.' });
          return;
        }
        partUpdates.participant_name = cleanName;
      }
      if (b.dob !== undefined) {
        const cleanDob = String(b.dob).trim();
        const ageCheck = parseIsoDate(cleanDob) ? calculateAgeOnEventDate(cleanDob) : null;
        if (!ageCheck || !ageCheck.isValidChildDob) {
          res.status(400).json({ error: ageCheck?.validationMessage || 'Invalid child date of birth.' });
          return;
        }
        partUpdates.dob = cleanDob;
      }
      if (b.parent_name !== undefined) {
        const cleanParent = String(b.parent_name).trim();
        if (cleanParent.length < 2 || cleanParent.length > 120) {
          res.status(400).json({ error: 'Parent / Guardian name must be between 2 and 120 characters.' });
          return;
        }
        partUpdates.parent_name = cleanParent;
      }
      if (b.mobile !== undefined) {
        const cleanMobile = String(b.mobile).trim();
        const mobileCheck = validateIndianMobile(cleanMobile, 'en');
        if (!mobileCheck.valid) {
          res.status(400).json({ error: mobileCheck.error || 'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.' });
          return;
        }
        partUpdates.mobile = mobileCheck.normalized;
      }
      if (b.address !== undefined) {
        partUpdates.address = String(b.address).trim() || 'Not Provided';
      }

      if (Object.keys(partUpdates).length > 0) {
        const { error: partErr } = await supabase
          .from('participants')
          .update(partUpdates)
          .eq('id', existingReg.participant_id);
        if (partErr) throw partErr;
      }

      const regUpdates: Record<string, unknown> = {};
      if (b.category_code !== undefined) {
        const cleanCat = String(b.category_code).trim().toUpperCase();
        if (!cleanCat) {
          res.status(400).json({ error: 'Age category code cannot be empty.' });
          return;
        }
        regUpdates.category_code = cleanCat;
      }
      if (b.answers !== undefined && typeof b.answers === 'object') {
        regUpdates.answers = b.answers;
      }
      if (
        b.status !== undefined &&
        ['registered', 'confirmed', 'cancelled', 'checked_in', 'pending_review'].includes(String(b.status))
      ) {
        regUpdates.status = String(b.status);
      }

      if (b.reviewAction === 'approve' || b.reviewAction === 'reject') {
        const currentAnswers =
          existingReg.answers && typeof existingReg.answers === 'object'
            ? { ...(existingReg.answers as Record<string, unknown>) }
            : {};
        currentAnswers._review_status =
          b.reviewAction === 'approve' ? 'approved' : 'rejected';
        currentAnswers._reviewed_at = new Date().toISOString();
        regUpdates.answers = currentAnswers;
        regUpdates.status = b.reviewAction === 'approve' ? 'registered' : 'cancelled';
      }

      let updatedReg = existingReg;
      if (Object.keys(regUpdates).length > 0) {
        const { data, error: regErr } = await supabase
          .from('registrations')
          .update(regUpdates)
          .eq('id', id)
          .select('*')
          .single();
        if (regErr) throw regErr;
        updatedReg = data;
      }

      res.json({ registration: updatedReg });
    } catch (err) {
      console.error('[PATCH /api/admin/registrations/:id] failed:', err);
      res.status(500).json({
        error: extractErrorMessage(err, 'Failed to update registration.'),
      });
    }
  });

  apiRouter.delete('/admin/registrations/:id', requireAdmin, async (req, res) => {
    const id = String(req.params.id || '').trim();
    if (!/^[0-9a-f-]{36}$/i.test(id)) {
      res.status(400).json({ error: 'Invalid registration ID.' });
      return;
    }

    try {
      const supabase = getServiceSupabase();
      const result = await deleteRegistrationWithParticipantCleanup(supabase, id);
      if (!result.deleted) {
        res.status(404).json({ error: 'Registration not found.' });
        return;
      }

      res.json({
        deleted: true,
        participantDeleted: result.participantDeleted,
      });
    } catch (err) {
      console.error('[DELETE /api/admin/registrations/:id] failed:', err);
      res.status(500).json({
        error: extractErrorMessage(err, 'Failed to delete registration.'),
      });
    }
  });

  apiRouter.post('/admin/registrations/bulk-cleanup', requireAdmin, async (req, res) => {
    try {
      const body = req.body || {};
      const mode = body.mode === 'demo' ? 'demo' : 'selected';
      const supabase = getServiceSupabase();

      let targetIds: string[] = [];
      let deletedCodes: string[] = [];

      if (mode === 'demo') {
        const [regRes, partRes] = await Promise.all([
          supabase.from('registrations').select('id, registration_code, participant_id'),
          supabase.from('participants').select('id, participant_name, parent_name'),
        ]);
        if (regRes.error) throw regRes.error;
        if (partRes.error) throw partRes.error;

        const partMap = new Map<string, { participant_name?: string; parent_name?: string }>();
        for (const p of (partRes.data || []) as Array<{
          id: string;
          participant_name?: string;
          parent_name?: string;
        }>) {
          partMap.set(p.id, p);
        }

        for (const r of (regRes.data || []) as Array<{
          id: string;
          registration_code: string;
          participant_id: string;
        }>) {
          const part = partMap.get(r.participant_id);
          if (part && isDemoParticipantRecord(part)) {
            targetIds.push(r.id);
            deletedCodes.push(r.registration_code);
          }
        }
      } else {
        const rawIds: unknown[] = Array.isArray(body.ids) ? body.ids : [];
        targetIds = rawIds
          .map((item) => String(item || '').trim())
          .filter((item) => /^[0-9a-f-]{36}$/i.test(item));
      }

      if (targetIds.length === 0) {
        res.json({
          deletedCount: 0,
          deletedParticipantsCount: 0,
          deletedCodes: [],
        });
        return;
      }

      const result = await bulkDeleteRegistrationsWithParticipantCleanup(
        supabase,
        targetIds
      );

      res.json({
        deletedCount: result.deletedCount,
        deletedParticipantsCount: result.deletedParticipantsCount,
        deletedCodes,
      });
    } catch (err) {
      console.error('[POST /api/admin/registrations/bulk-cleanup] failed:', err);
      res.status(500).json({
        error: extractErrorMessage(err, 'Bulk cleanup failed.'),
      });
    }
  });

  apiRouter.get('/admin/registrations/:id/attachment', requireAdmin, async (req, res) => {
    const id = req.params.id;
    try {
      const supabase = getServiceSupabase();
      const { data: reg, error } = await supabase
        .from('registrations')
        .select('pdf_path')
        .eq('id', id)
        .single();

      if (error || !reg?.pdf_path) {
        res.status(404).json({ error: 'No attachment found for this registration.' });
        return;
      }

      const { data: signed, error: signErr } = await supabase.storage
        .from(STORAGE_BUCKET)
        .createSignedUrl(String(reg.pdf_path), 120);

      if (signErr || !signed?.signedUrl) {
        throw signErr || new Error('Could not generate signed URL.');
      }

      res.json({ url: signed.signedUrl });
    } catch (err) {
      console.error('[GET /api/admin/registrations/:id/attachment] failed:', err);
      res.status(500).json({
        error: extractErrorMessage(err, 'Failed to fetch attachment URL.'),
      });
    }
  });

  // Admin: Download All Events Excel (.xlsx) Workbook (4 identically formatted worksheets)
  apiRouter.get('/admin/events/export-all', requireAdmin, async (req, res) => {
    try {
      const supabase = getServiceSupabase();
      const allEvents = await loadPortalEvents(supabase, true);

      const [regRes, partRes] = await Promise.all([
        supabase
          .from('registrations')
          .select('*')
          .order('created_at', { ascending: true }),
        supabase.from('participants').select('*'),
      ]);

      if (regRes.error) throw regRes.error;
      if (partRes.error) throw partRes.error;

      const participantMap = new Map<string, ParticipantRecord>();
      for (const p of (partRes.data || []) as ParticipantRecord[]) {
        participantMap.set(p.id, p);
      }

      const categoryFilter = String(req.query.categoryCode || 'all').trim();
      const statusFilter = String(req.query.status || 'all').trim();
      const eventDateFilter = String(req.query.eventDate || '').trim();
      const regDateFilter = String(req.query.regDate || '').trim();
      const searchFilter = String(req.query.search || '').trim().toLowerCase();

      const allRegistrations = (regRes.data || []) as RegistrationRecord[];
      const eventsById = new Map(allEvents.map((ev) => [ev.id, ev]));

      const filteredRegistrations = allRegistrations.filter((r) => {
        const ev = eventsById.get(r.event_id);
        if (!ev) return false;
        if (eventDateFilter && ev.event_date !== eventDateFilter) return false;
        if (categoryFilter && categoryFilter !== 'all' && r.category_code !== categoryFilter) {
          return false;
        }
        if (statusFilter && statusFilter !== 'all' && r.status !== statusFilter) {
          return false;
        }
        if (regDateFilter) {
          const istDate = new Date(new Date(r.created_at).getTime() + 5.5 * 60 * 60 * 1000)
            .toISOString()
            .slice(0, 10);
          if (istDate !== regDateFilter) return false;
        }
        if (searchFilter) {
          const part = participantMap.get(r.participant_id);
          const matches =
            r.registration_code.toLowerCase().includes(searchFilter) ||
            (part?.participant_name || '').toLowerCase().includes(searchFilter) ||
            (part?.parent_name || '').toLowerCase().includes(searchFilter) ||
            (part?.mobile || '').toLowerCase().includes(searchFilter);
          if (!matches) return false;
        }
        return true;
      });

      const lang: AppLanguage =
        String(req.query.lang || '').toLowerCase() === 'hi' ? 'hi' : 'en';

      const workbook = await buildAllEventsExportWorkbook(
        allEvents,
        filteredRegistrations,
        participantMap,
        lang
      );
      const xlsxBuffer = await workbook.xlsx.writeBuffer();
      const buffer = Buffer.from(xlsxBuffer);

      const allEventsFilename =
        lang === 'hi'
          ? 'Pushp-Baal-Mela-6_All-Events_Hindi.xlsx'
          : 'Pushp-Baal-Mela-6_All-Events.xlsx';

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${allEventsFilename}"`
      );
      res.send(buffer);
    } catch (err) {
      console.error('[GET /api/admin/events/export-all] failed:', err);
      res.status(500).json({
        error: extractErrorMessage(err, 'Failed to export all events Excel workbook.'),
      });
    }
  });

  // Admin: Separate Excel (.xlsx) Export for Every Event
  apiRouter.get('/admin/events/:eventId/export', requireAdmin, async (req, res) => {
    const eventId = req.params.eventId;
    try {
      const supabase = getServiceSupabase();
      const allEvents = await loadPortalEvents(supabase, true);
      const event = allEvents.find((e) => e.id === eventId);

      if (!event) {
        res.status(404).json({ error: 'Event not found.' });
        return;
      }

      const [regRes, partRes] = await Promise.all([
        supabase
          .from('registrations')
          .select('*')
          .eq('event_id', eventId)
          .order('created_at', { ascending: true }),
        supabase.from('participants').select('*'),
      ]);

      if (regRes.error) throw regRes.error;
      if (partRes.error) throw partRes.error;

      const participantMap = new Map<string, ParticipantRecord>();
      for (const p of (partRes.data || []) as ParticipantRecord[]) {
        participantMap.set(p.id, p);
      }

      const categoryFilter = String(req.query.categoryCode || 'all').trim();
      const statusFilter = String(req.query.status || 'all').trim();
      const eventDateFilter = String(req.query.eventDate || '').trim();
      const regDateFilter = String(req.query.regDate || '').trim();
      const searchFilter = String(req.query.search || '').trim().toLowerCase();

      const allRegistrations = (regRes.data || []) as RegistrationRecord[];
      const registrations = allRegistrations.filter((r) => {
        if (r.event_id !== eventId) return false;
        if (eventDateFilter && event.event_date !== eventDateFilter) return false;
        if (categoryFilter && categoryFilter !== 'all' && r.category_code !== categoryFilter) {
          return false;
        }
        if (statusFilter && statusFilter !== 'all' && r.status !== statusFilter) {
          return false;
        }
        if (regDateFilter) {
          const istDate = new Date(new Date(r.created_at).getTime() + 5.5 * 60 * 60 * 1000)
            .toISOString()
            .slice(0, 10);
          if (istDate !== regDateFilter) return false;
        }
        if (searchFilter) {
          const part = participantMap.get(r.participant_id);
          const matches =
            r.registration_code.toLowerCase().includes(searchFilter) ||
            (part?.participant_name || '').toLowerCase().includes(searchFilter) ||
            (part?.parent_name || '').toLowerCase().includes(searchFilter) ||
            (part?.mobile || '').toLowerCase().includes(searchFilter);
          if (!matches) return false;
        }
        return true;
      });

      const lang: AppLanguage =
        String(req.query.lang || '').toLowerCase() === 'hi' ? 'hi' : 'en';

      const workbook = await buildEventExportWorkbook(
        event,
        registrations,
        participantMap,
        lang
      );

      const langSuffix = lang === 'hi' ? '_Hindi' : '';
      const fileSlug =
        `Pushp-Baal-Mela-6_${event.id_prefix}_${event.name.replace(/[^a-zA-Z0-9]+/g, '-')}${langSuffix}`.slice(
          0,
          75
        );

      const xlsxBuffer = await workbook.xlsx.writeBuffer();
      const buffer = Buffer.from(xlsxBuffer);

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${fileSlug}.xlsx"`
      );
      res.send(buffer);
    } catch (err) {
      console.error('[GET /api/admin/events/:eventId/export] failed:', err);
      res.status(500).json({
        error: extractErrorMessage(err, 'Failed to export Excel workbook.'),
      });
    }
  });

  // JSON 404 for unknown API paths (works across Express & Netlify Functions)
  apiRouter.use((_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Mount under both /api (standard Express / Netlify original path) and /.netlify/functions/api
  app.use('/api', apiRouter);
  app.use('/.netlify/functions/api', apiRouter);

  // Sanitized global error handler for API requests
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (!req.path.startsWith('/api') && !req.path.startsWith('/.netlify/functions/api')) {
      next(err);
      return;
    }
    console.error('[API Error]', req.method, req.path, err);
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
    res.status(500).json({
      error: extractErrorMessage(err, 'Unexpected server error.'),
    });
  });

  return app;
}
