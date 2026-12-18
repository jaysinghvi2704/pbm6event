import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  MapPin,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  getLocalizedCategoryName,
  getLocalizedEventDescription,
  getLocalizedEventName,
  getLocalizedEventRules,
  getLocalizedEventVenue,
  getLocalizedPaintingThemes,
  getLocalizedPerformanceCategory,
  getLocalizedSecondaryHeadline,
} from '../i18n/eventContent';
import type {
  PortalEvent,
  RegistrationConfirmation,
} from '../types/portal';
import {
  calculateAgeOnEventDate,
  checkEventEligibility,
  formatEventAgeSummary,
  formatEventDateWithWeekday,
  formatReadableDate,
  formatTime12h,
  validateIndianMobile,
} from '../utils/eligibility';
import { getEventTheme } from '../utils/illustrations';
import { downloadRegistrationReceiptPdf } from '../utils/pdfReceipt';
import { FreeEntryTag } from './CarnivalDecor';
import { DobSelector } from './DobSelector';

interface RegistrationModalProps {
  event: PortalEvent | null;
  initialDob: string;
  onClose: () => void;
  onSuccess: (confirmation: RegistrationConfirmation) => void;
}

export function RegistrationModal({
  event,
  initialDob,
  onClose,
  onSuccess,
}: RegistrationModalProps) {
  const { lang, t, localizeError } = useLanguage();
  const [participantName, setParticipantName] = useState('');
  const [dob, setDob] = useState(initialDob);
  const [parentName, setParentName] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [pdfDownloading, setPdfDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] =
    useState<RegistrationConfirmation | null>(null);
  const [reviewNotice, setReviewNotice] = useState<string | null>(null);

  if (!event) return null;

  const theme = getEventTheme(event.id);
  const isCapacityFull =
    typeof event.capacity === 'number' &&
    event.capacity > 0 &&
    event.registration_count >= event.capacity;

  const eligibility = dob
    ? checkEventEligibility(event, dob, lang)
    : {
        eligible: false,
        matchingCategory: null,
        reason: t.errEnterDobFirst,
        ageSummary: '',
      };
  const ageCalc = dob ? calculateAgeOnEventDate(dob, undefined, lang) : null;

  const localizedTitle = getLocalizedEventName(event, lang);
  const secondaryHeadline = getLocalizedSecondaryHeadline(event, lang);
  const localizedDescription = getLocalizedEventDescription(event, lang);
  const localizedVenue = getLocalizedEventVenue(event, lang);
  const localizedPaintingThemes = getLocalizedPaintingThemes(
    event.painting_themes,
    lang
  );
  const localizedRules = getLocalizedEventRules(event.rules || [], lang);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!event) return;
    setError(null);

    if (!event.registration_open) {
      setError(t.errEventClosed);
      return;
    }

    if (isCapacityFull) {
      setError(t.errCapacityFull);
      return;
    }

    if (!eligibility.eligible) {
      setError(eligibility.reason || t.errDobNotEligible);
      return;
    }

    const mobileCheck = validateIndianMobile(mobile, lang);
    if (!mobileCheck.valid) {
      setError(mobileCheck.error || t.errInvalidMobile);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event_id: event.id,
          participant_name: participantName.trim(),
          dob,
          parent_name: parentName.trim(),
          mobile: mobileCheck.normalized,
          address: address.trim(),
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setError(`${t.errUnexpectedResponse} (HTTP ${res.status})`);
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(localizeError(data.error) || t.errUnexpectedResponse);
        return;
      }

      if (data.flaggedForReview) {
        setReviewNotice(
          localizeError(data.message) || t.regVerificationDefaultMsg
        );
        return;
      }

      const conf = data as RegistrationConfirmation;
      setConfirmation(conf);
      onSuccess(conf);
    } catch {
      setError(t.errNetworkRegister);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDownloadPdf() {
    if (!confirmation) return;
    try {
      setError(null);
      setPdfDownloading(true);
      await downloadRegistrationReceiptPdf({
        registration: confirmation.registration,
        participant: confirmation.participant,
        event: confirmation.event,
        ageCategory: confirmation.ageCategory,
        lang,
      });
    } catch (pdfErr) {
      const msg = pdfErr instanceof Error ? pdfErr.message : '';
      setError(
        `${t.errPdfFailedPrefix} (${confirmation.registration.registration_code}) ${msg}`.trim()
      );
    } finally {
      setPdfDownloading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#FFFDF9] rounded-t-3xl sm:rounded-3xl max-w-3xl w-full border border-amber-200/80 shadow-2xl overflow-hidden my-0 sm:my-6 max-h-[92dvh] sm:max-h-[92vh] flex flex-col">
        <div
          className={`h-2 w-full bg-gradient-to-r ${theme.accentBar} shrink-0`}
          aria-hidden="true"
        />
        {/* Header */}
        <div
          className={`px-4 py-4 sm:px-6 sm:py-5 border-b border-amber-100 ${theme.modalAccentBg} flex items-start justify-between gap-3 sm:gap-4 shrink-0`}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 mb-1.5">
              <span className={`font-mono font-bold ${theme.eyebrowText}`}>
                {event.id_prefix}
              </span>
              <span aria-hidden="true">·</span>
              <span>{formatEventAgeSummary(event, lang)}</span>
              <FreeEntryTag size="xs" />
            </div>
            <h2
              id="event-modal-title"
              className="font-display text-lg sm:text-2xl font-bold text-slate-900 leading-snug break-words"
            >
              {localizedTitle}
            </h2>
            {secondaryHeadline && (
              <p className={`text-xs sm:text-sm font-semibold mt-0.5 break-words ${theme.modalSubtext}`}>
                {secondaryHeadline}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.regModalCloseAria}
            className="min-w-[44px] min-h-[44px] -mr-1.5 -mt-1 flex items-center justify-center rounded-xl text-slate-600 hover:bg-white/80 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-5 sm:space-y-6">
          {reviewNotice ? (
            <div className="space-y-6 py-4">
              <div
                role="status"
                className="p-6 rounded-2xl bg-amber-50 border border-amber-300 text-center space-y-3"
              >
                <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white mx-auto flex items-center justify-center">
                  <AlertCircle className="w-7 h-7" />
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                  {t.regVerificationRequiredTitle}
                </h3>
                <p className="text-sm sm:text-base font-medium text-amber-950 max-w-md mx-auto">
                  {reviewNotice}
                </p>
              </div>
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 min-h-[44px] py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {t.backToEvents}
                </button>
              </div>
            </div>
          ) : confirmation ? (
            <div className="space-y-6 py-2">
              <div className="p-6 rounded-3xl bg-gradient-to-br from-emerald-50 via-teal-50/70 to-amber-50/60 border border-emerald-200 text-center space-y-3 shadow-xs">
                <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white mx-auto flex items-center justify-center shadow-xs">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h3 className="font-display text-2xl font-extrabold text-slate-900">
                  {t.regConfirmedTitle}
                </h3>
                <p className="text-sm text-slate-700 max-w-md mx-auto">
                  {confirmation.participant.participant_name}{' '}
                  {t.regConfirmedIsRegisteredFor}{' '}
                  <span className="font-semibold text-slate-900">
                    {getLocalizedEventName(confirmation.event, lang)}
                  </span>
                  {confirmation.ageCategory
                    ? ` (${getLocalizedCategoryName(
                        confirmation.ageCategory.category_name,
                        lang
                      )})`
                    : ''}
                  .
                </p>

                <div className="inline-block max-w-full px-5 sm:px-6 py-3 rounded-2xl bg-white border-2 border-amber-300 mt-2 shadow-xs">
                  <span className="block text-[11px] font-semibold text-amber-800">
                    {t.regUniqueIdLabel}
                  </span>
                  <span className="font-mono text-xl sm:text-2xl font-bold tracking-tight text-slate-900 break-all">
                    {confirmation.registration.registration_code}
                  </span>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 text-sm bg-white rounded-2xl p-5 border border-amber-200/80 shadow-xs">
                <div>
                  <span className="text-slate-500 block text-xs">
                    {t.regParticipantLabel}
                  </span>
                  <span className="font-semibold text-slate-900">
                    {confirmation.participant.participant_name}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">
                    {t.regDobLabel}
                  </span>
                  <span className="font-semibold text-slate-900">
                    {formatReadableDate(confirmation.participant.dob, lang)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">
                    {t.regParentGuardianLabel}
                  </span>
                  <span className="font-semibold text-slate-900">
                    {confirmation.participant.parent_name} · {confirmation.participant.mobile}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">
                    {t.regScheduleLabel}
                  </span>
                  <span className="font-semibold text-slate-900">
                    {formatEventDateWithWeekday(confirmation.event.event_date, lang)} ·{' '}
                    {formatTime12h(confirmation.event.start_time, lang)}
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  disabled={pdfDownloading}
                  onClick={handleDownloadPdf}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-6 min-h-[46px] py-3 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 disabled:opacity-60 transition-colors shadow-xs cursor-pointer"
                >
                  {pdfDownloading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>{pdfDownloading ? t.preparingPdf : t.downloadPdfReceipt}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 min-h-[46px] py-3 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  {t.backToEvents}
                </button>
              </div>
              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800"
                >
                  {error}
                </div>
              )}
            </div>
          ) : (
            <>
              {/* 1. Event Description (paired with Event Title in header) */}
              {localizedDescription && (
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                  {localizedDescription}
                </p>
              )}

              {/* 2. Event Date, Time & Venue */}
              <div className="grid sm:grid-cols-2 gap-3 text-sm bg-white p-4 rounded-2xl border border-amber-200/80 shadow-xs">
                <div className="flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                  <div>
                    <span className="block text-xs text-slate-500">
                      {t.quickViewEventDate}
                    </span>
                    <span className="font-semibold text-slate-900">
                      {formatEventDateWithWeekday(event.event_date, lang)}
                    </span>
                  </div>
                </div>
                {event.reporting_time ? (
                  <>
                    <div className="flex items-start gap-2.5">
                      <Clock className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                      <div>
                        <span className="block text-xs text-slate-500">
                          {t.quickViewReportingTime}
                        </span>
                        <span className="font-semibold text-slate-900">
                          {formatTime12h(event.reporting_time, lang)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Clock className="w-4 h-4 text-sky-600 mt-0.5 shrink-0" />
                      <div>
                        <span className="block text-xs text-slate-500">
                          {t.quickViewCompetitionStartTime}
                        </span>
                        <span className="font-semibold text-slate-900">
                          {`${formatTime12h(event.start_time, lang)}${
                            event.id === 'rangotsav' ? ` ${t.onwardsSuffix}` : ''
                          }`}
                        </span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                    <div>
                      <span className="block text-xs text-slate-500">
                        {t.quickViewStartTime}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {`${formatTime12h(event.start_time, lang)} ${t.onwardsSuffix}`}
                      </span>
                    </div>
                  </div>
                )}
                <div className={`flex items-start gap-2.5 ${event.reporting_time ? '' : 'sm:col-span-2'}`}>
                  <MapPin className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
                  <div>
                    <span className="block text-xs text-slate-500">
                      {t.quickViewVenue}
                    </span>
                    <span className="font-semibold text-slate-900">
                      {localizedVenue}
                    </span>
                  </div>
                </div>
              </div>

              {(event.id === 'rangotsav' ||
                event.id === 'one_minute' ||
                event.id === 'fancy_dress' ||
                event.id === 'smart_baby' ||
                (typeof event.capacity === 'number' && event.capacity > 0)) && (
                <div className="px-4 py-3 rounded-2xl bg-emerald-50/75 border border-emerald-200 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <FreeEntryTag size="xs" />
                    <span>
                      <strong className="text-emerald-900">{t.regFreeBannerFree}</strong> ·{' '}
                      {t.regFreeBannerDetailsPrefix}{' '}
                      <span className="font-mono font-bold text-emerald-900">{event.id_prefix}</span>{' '}
                      {t.regFreeBannerDetailsSuffix}
                    </span>
                  </div>
                  {typeof event.capacity === 'number' && event.capacity > 0 && (
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {Math.max(0, event.capacity - event.registration_count)} /{' '}
                      {event.capacity} {t.seatsRemainingText}
                    </span>
                  )}
                </div>
              )}

              {/* 3. Age Categories & DOB Eligibility */}
              {event.age_categories.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    {t.regAgeCategoriesHeading}
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {event.age_categories.map((cat) => (
                      <div
                        key={cat.id}
                        className={`p-3 rounded-xl border text-xs ${
                          eligibility.matchingCategory?.id === cat.id
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-950 shadow-xs'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        <div className="font-semibold">
                          {getLocalizedCategoryName(cat.category_name, lang)}
                        </div>
                        <div className="text-slate-500 mt-0.5">
                          {t.quickViewDobPrefix} {formatReadableDate(cat.dob_start, lang)}{' '}
                          {t.quickViewTo} {formatReadableDate(cat.dob_end, lang)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Performance Categories (display only, no extra form fields) */}
              {event.performance_categories && event.performance_categories.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    {t.quickViewPerformanceCategoriesHeading}
                  </h3>
                  <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {event.performance_categories.map((category) => (
                      <div
                        key={category}
                        className="px-3.5 py-2.5 rounded-xl border border-sky-200/80 bg-sky-50/50 text-xs sm:text-sm font-medium text-slate-800"
                      >
                        {getLocalizedPerformanceCategory(category, lang)}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Painting Themes & Suggested Topics (display only, no extra form fields) */}
              {localizedPaintingThemes && localizedPaintingThemes.length > 0 && (
                <div className="space-y-3">
                  <div>
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      {t.quickViewPaintingThemesHeading}
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {t.quickViewPaintingThemesIntro}
                    </p>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {localizedPaintingThemes.map((item, idx) => (
                      <div
                        key={item.theme}
                        className="p-3.5 rounded-2xl border border-rose-200/70 bg-white space-y-2"
                      >
                        <h4 className="font-display text-xs font-bold text-rose-900 uppercase tracking-wide">
                          {idx + 1}. {item.theme}
                        </h4>
                        <ul className="space-y-1 text-xs text-slate-700 list-disc list-inside">
                          {item.topics.map((topic) => (
                            <li key={topic}>{topic}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. Event Rules & Guidelines */}
              <section
                aria-labelledby="event-rules-heading"
                className="p-4 sm:p-5 rounded-2xl bg-amber-50/75 border border-amber-200 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3
                    id="event-rules-heading"
                    className="font-display text-base font-bold text-slate-900"
                  >
                    {t.quickViewRulesHeading}
                  </h3>
                  {localizedRules.length > 0 && (
                    <span className="text-xs font-semibold text-amber-900 tabular-nums">
                      {localizedRules.length}{' '}
                      {localizedRules.length === 1
                        ? t.quickViewRuleSingular
                        : t.quickViewRulePlural}
                    </span>
                  )}
                </div>

                {localizedRules.length > 0 ? (
                  <ol className="space-y-3">
                    {localizedRules.map((rule, idx) => (
                      <li
                        key={`${event.id}-rule-${idx}`}
                        className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed"
                      >
                        <span
                          aria-hidden="true"
                          className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-white border border-amber-300 text-xs font-bold text-amber-900 shrink-0 mt-0.5 tabular-nums"
                        >
                          {idx + 1}
                        </span>
                        <div className="flex-1 whitespace-pre-line break-words">
                          {rule}
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-sm text-slate-600">{t.quickViewRulesSoon}</p>
                )}
              </section>

              {(!event.registration_open || isCapacityFull) && (
                <div className="p-4 rounded-2xl bg-slate-100 border border-slate-200 flex items-center gap-3 text-sm text-slate-700">
                  <AlertCircle className="w-5 h-5 text-slate-600 shrink-0" />
                  <span>
                    {isCapacityFull ? t.regFullBanner : t.regClosedBanner}
                  </span>
                </div>
              )}

              {/* Registration Form (Exact existing fields preserved) */}
              <form
                onSubmit={handleSubmit}
                className="space-y-5 p-4 sm:p-5 rounded-2xl bg-white border border-amber-200/80 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-amber-100">
                  <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                    {t.regFormHeading}
                  </h3>
                  {dob && (
                    <span
                      className={`text-xs font-semibold ${
                        eligibility.eligible ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {eligibility.eligible
                        ? `${eligibility.reason} (${ageCalc?.formatted})`
                        : eligibility.reason}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="min-w-0 sm:col-span-2">
                    <label
                      htmlFor="reg-child-name"
                      className="block text-sm font-semibold text-slate-700 mb-1.5"
                    >
                      {t.regChildFullNameLabel} <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="reg-child-name"
                      type="text"
                      required
                      value={participantName}
                      onChange={(e) => setParticipantName(e.target.value)}
                      placeholder={t.regChildFullNamePlaceholder}
                      className="w-full min-w-0 px-3.5 min-h-[44px] py-2.5 rounded-xl border border-slate-300 bg-white text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400"
                    />
                  </div>

                  <div className="min-w-0 sm:col-span-2">
                    <DobSelector
                      idPrefix="reg-child-dob"
                      label={t.regChildDobLabel}
                      required
                      value={dob}
                      onChange={setDob}
                      showClearButton
                      accent="amber"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-parent-name"
                      className="block text-sm font-semibold text-slate-700 mb-1.5"
                    >
                      {t.regParentNameLabel} <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="reg-parent-name"
                      type="text"
                      required
                      value={parentName}
                      onChange={(e) => setParentName(e.target.value)}
                      placeholder={t.regParentNamePlaceholder}
                      className="w-full px-3.5 min-h-[44px] py-2.5 rounded-xl border border-slate-300 bg-white text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-parent-phone"
                      className="block text-sm font-semibold text-slate-700 mb-1.5"
                    >
                      {t.regParentPhoneLabel} <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="reg-parent-phone"
                      type="tel"
                      inputMode="numeric"
                      required
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder={t.regParentPhonePlaceholder}
                      className="w-full px-3.5 min-h-[44px] py-2.5 rounded-xl border border-slate-300 bg-white text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">{t.mobileFieldHint}</p>
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="reg-address"
                      className="block text-sm font-semibold text-slate-700 mb-1.5"
                    >
                      {t.regAddressLabel}
                    </label>
                    <input
                      id="reg-address"
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder={t.regAddressPlaceholder}
                      className="w-full px-3.5 min-h-[44px] py-2.5 rounded-xl border border-slate-300 bg-white text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400"
                    />
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-800"
                  >
                    <p className="font-medium whitespace-pre-line leading-relaxed">{error}</p>
                  </div>
                )}

                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 sm:gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full sm:w-auto px-5 min-h-[44px] py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    {t.cancelBtn}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !event.registration_open || isCapacityFull}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 min-h-[46px] py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-orange-500 text-white text-sm font-semibold hover:from-rose-700 hover:to-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{t.submittingBtn}</span>
                      </>
                    ) : (
                      <span>{t.confirmRegistrationBtn}</span>
                    )}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
