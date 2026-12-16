import type { EventAgeCategory, PortalEvent } from '../types/portal';
import {
  EN_TRANSLATIONS,
  HI_TRANSLATIONS,
  type AppLanguage,
} from '../i18n/translations';
import { getLocalizedCategoryName } from '../i18n/eventContent';

export const EVENT_START_DATE = '2027-01-09';
export const EVENT_DATES_DISPLAY = '9 & 10 January 2027';
export const EVENT_VENUE_DISPLAY =
  'Shri Devendra Dham, Opposite Celebration Mall, Udaipur, Rajasthan';

export interface CalculatedAge {
  years: number;
  months: number;
  days: number;
  decimalYears: number;
  formatted: string;
  isValidChildDob: boolean;
  validationMessage?: string;
}

export interface EligibilityResult {
  eligible: boolean;
  matchingCategory: EventAgeCategory | null;
  reason: string;
  ageSummary: string;
}

export function parseIsoDate(
  dateStr: string
): { year: number; month: number; day: number } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return { year: y, month: m, day: d };
}

export function isLeapYear(year: number): boolean {
  if (!Number.isInteger(year)) return false;
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInMonth(
  month: number | null,
  year: number | null
): number {
  if (!month || !Number.isInteger(month) || month < 1 || month > 12) {
    return 31;
  }
  if (month === 2) {
    if (year === null || !Number.isInteger(year)) return 29;
    return isLeapYear(year) ? 29 : 28;
  }
  if (month === 4 || month === 6 || month === 9 || month === 11) {
    return 30;
  }
  return 31;
}

export function buildIsoDate(
  year: number,
  month: number,
  day: number
): string | null {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day)
  ) {
    return null;
  }
  const iso = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return parseIsoDate(iso) ? iso : null;
}

const MONTH_NAMES_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const MONTH_NAMES_HI = [
  'जनवरी',
  'फ़रवरी',
  'मार्च',
  'अप्रैल',
  'मई',
  'जून',
  'जुलाई',
  'अगस्त',
  'सितंबर',
  'अक्टूबर',
  'नवंबर',
  'दिसंबर',
] as const;

export function getMonthNames(lang: AppLanguage = 'en'): readonly string[] {
  return lang === 'hi' ? MONTH_NAMES_HI : MONTH_NAMES_EN;
}

export function calculateAgeOnEventDate(
  dobStr: string,
  refDateStr: string = EVENT_START_DATE,
  lang: AppLanguage = 'en'
): CalculatedAge | null {
  const dict = lang === 'hi' ? HI_TRANSLATIONS : EN_TRANSLATIONS;
  const dob = parseIsoDate(dobStr);
  const ref = parseIsoDate(refDateStr);
  if (!dob || !ref) return null;

  const dobUtc = Date.UTC(dob.year, dob.month - 1, dob.day);
  const refUtc = Date.UTC(ref.year, ref.month - 1, ref.day);

  if (dobUtc >= refUtc) {
    return {
      years: 0,
      months: 0,
      days: 0,
      decimalYears: 0,
      formatted: dict.ageInvalidDate,
      isValidChildDob: false,
      validationMessage: dict.ageBeforeEventError,
    };
  }

  let years = ref.year - dob.year;
  let months = ref.month - dob.month;
  let days = ref.day - dob.day;

  if (days < 0) {
    months -= 1;
    const prevMonthLastDay = new Date(
      Date.UTC(ref.year, ref.month - 1, 0)
    ).getUTCDate();
    days += prevMonthLastDay;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const monthLabel = months === 1 ? dict.ageMonthSingular : dict.ageMonthPlural;
  const yearLabel = years === 1 ? dict.ageYearSingular : dict.ageYearPlural;
  const formatted = `${years} ${yearLabel}, ${months} ${monthLabel}`;

  if (years > 21) {
    return {
      years,
      months,
      days,
      decimalYears: Number((years + months / 12).toFixed(1)),
      formatted,
      isValidChildDob: false,
      validationMessage: dict.ageExceeds21Error,
    };
  }

  const decimalYears = Number((years + months / 12).toFixed(1));

  return {
    years,
    months,
    days,
    decimalYears,
    formatted,
    isValidChildDob: true,
  };
}

export function checkEventEligibility(
  event: PortalEvent,
  dobStr: string,
  lang: AppLanguage = 'en'
): EligibilityResult {
  const dict = lang === 'hi' ? HI_TRANSLATIONS : EN_TRANSLATIONS;
  const age = calculateAgeOnEventDate(dobStr, EVENT_START_DATE, lang);
  if (!age || !age.isValidChildDob) {
    return {
      eligible: false,
      matchingCategory: null,
      reason: age?.validationMessage || dict.ageEnterValidDob,
      ageSummary: '',
    };
  }

  const categories = event.age_categories || [];
  if (categories.length === 0) {
    return {
      eligible: true,
      matchingCategory: null,
      reason: dict.ageOpenToAll,
      ageSummary: age.formatted,
    };
  }

  const match = categories.find(
    (cat) => dobStr >= cat.dob_start && dobStr <= cat.dob_end
  );

  if (match) {
    const catName = getLocalizedCategoryName(match.category_name, lang);
    return {
      eligible: true,
      matchingCategory: match,
      reason: `${dict.ageEligiblePrefix} · ${catName}`,
      ageSummary: age.formatted,
    };
  }

  const rangesText = categories
    .map((c) => {
      const catName = getLocalizedCategoryName(c.category_name, lang);
      return `${catName} (${formatReadableDate(c.dob_start, lang)} – ${formatReadableDate(c.dob_end, lang)})`;
    })
    .join(dict.ageOrJoiner);

  return {
    eligible: false,
    matchingCategory: null,
    reason: `${dict.ageDobRangePrefix} ${rangesText}`,
    ageSummary: age.formatted,
  };
}

export function formatReadableDate(
  dateStr: string,
  lang: AppLanguage = 'en'
): string {
  const parsed = parseIsoDate(dateStr);
  if (!parsed) return dateStr;
  const date = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day));
  return date.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatFullDate(
  dateStr: string,
  lang: AppLanguage = 'en'
): string {
  const parsed = parseIsoDate(dateStr);
  if (!parsed) return dateStr;
  const date = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day));
  return date.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatTime12h(
  timeStr: string,
  lang: AppLanguage = 'en'
): string {
  const dict = lang === 'hi' ? HI_TRANSLATIONS : EN_TRANSLATIONS;
  if (!timeStr) return dict.toBeAnnounced;
  const parts = timeStr.split(':');
  if (parts.length < 2) return timeStr;
  const hour24 = Number(parts[0]);
  const minute = parts[1];
  if (!Number.isFinite(hour24)) return timeStr;
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  if (lang === 'hi') {
    const periodHi =
      hour24 < 12 ? 'सुबह' : hour24 < 16 ? 'दोपहर' : hour24 < 20 ? 'शाम' : 'रात';
    return `${periodHi} ${hour12}:${minute}`;
  }
  const period = hour24 >= 12 ? 'PM' : 'AM';
  return `${hour12}:${minute} ${period}`;
}

export function formatEventAgeSummary(
  event: PortalEvent,
  lang: AppLanguage = 'en'
): string {
  const dict = lang === 'hi' ? HI_TRANSLATIONS : EN_TRANSLATIONS;
  const cats = event.age_categories || [];
  if (cats.length === 0) return dict.ageCriteriaNotConfigured;
  return cats
    .map((c) => getLocalizedCategoryName(c.category_name, lang))
    .join(' · ');
}
