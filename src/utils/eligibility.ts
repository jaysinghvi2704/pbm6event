import type { EventAgeCategory, PortalEvent } from '../types/portal';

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

export function calculateAgeOnEventDate(
  dobStr: string,
  refDateStr: string = EVENT_START_DATE
): CalculatedAge | null {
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
      formatted: 'Invalid date',
      isValidChildDob: false,
      validationMessage: 'Date of birth must be earlier than 9 January 2027.',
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

  if (years > 21) {
    return {
      years,
      months,
      days,
      decimalYears: Number((years + months / 12).toFixed(1)),
      formatted: `${years} years, ${months} months`,
      isValidChildDob: false,
      validationMessage:
        'Participant age exceeds 21 years for Pushp Baal Mela 6.0 children events.',
    };
  }

  const decimalYears = Number((years + months / 12).toFixed(1));
  const monthLabel = months === 1 ? 'month' : 'months';
  const yearLabel = years === 1 ? 'year' : 'years';

  return {
    years,
    months,
    days,
    decimalYears,
    formatted: `${years} ${yearLabel}, ${months} ${monthLabel}`,
    isValidChildDob: true,
  };
}

export function checkEventEligibility(
  event: PortalEvent,
  dobStr: string
): EligibilityResult {
  const age = calculateAgeOnEventDate(dobStr);
  if (!age || !age.isValidChildDob) {
    return {
      eligible: false,
      matchingCategory: null,
      reason: age?.validationMessage || 'Please enter a valid date of birth.',
      ageSummary: '',
    };
  }

  const categories = event.age_categories || [];
  if (categories.length === 0) {
    return {
      eligible: true,
      matchingCategory: null,
      reason: 'Open to all participants',
      ageSummary: age.formatted,
    };
  }

  const match = categories.find(
    (cat) => dobStr >= cat.dob_start && dobStr <= cat.dob_end
  );

  if (match) {
    return {
      eligible: true,
      matchingCategory: match,
      reason: `Eligible · ${match.category_name}`,
      ageSummary: age.formatted,
    };
  }

  const rangesText = categories
    .map(
      (c) =>
        `${c.category_name} (${formatReadableDate(c.dob_start)} – ${formatReadableDate(c.dob_end)})`
    )
    .join(' or ');

  return {
    eligible: false,
    matchingCategory: null,
    reason: `DOB must fall within ${rangesText}`,
    ageSummary: age.formatted,
  };
}

export function formatReadableDate(dateStr: string): string {
  const parsed = parseIsoDate(dateStr);
  if (!parsed) return dateStr;
  const date = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day));
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatTime12h(timeStr: string): string {
  if (!timeStr) return 'To be announced';
  const parts = timeStr.split(':');
  if (parts.length < 2) return timeStr;
  const hour24 = Number(parts[0]);
  const minute = parts[1];
  if (!Number.isFinite(hour24)) return timeStr;
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${minute} ${period}`;
}

export function formatEventAgeSummary(event: PortalEvent): string {
  const cats = event.age_categories || [];
  if (cats.length === 0) return 'Age criteria not configured';
  return cats.map((c) => c.category_name).join(' · ');
}
