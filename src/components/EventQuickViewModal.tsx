import { useEffect } from 'react';
import { Calendar, Clock, MapPin, Users, X } from 'lucide-react';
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
import type { PortalEvent } from '../types/portal';
import {
  EVENT_VENUE_DISPLAY,
  formatEventAgeSummary,
  formatEventDateWithWeekday,
  formatReadableDate,
  formatTime12h,
} from '../utils/eligibility';
import { getEventTheme } from '../utils/illustrations';
import { FreeEntryTag } from './CarnivalDecor';

interface EventQuickViewModalProps {
  event: PortalEvent | null;
  onClose: () => void;
}

export function EventQuickViewModal({ event, onClose }: EventQuickViewModalProps) {
  const { lang, t } = useLanguage();

  useEffect(() => {
    if (!event) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [event, onClose]);

  if (!event) return null;

  const theme = getEventTheme(event.id);
  const localizedTitle = getLocalizedEventName(event, lang);
  const secondaryHeadline = getLocalizedSecondaryHeadline(event, lang);
  const activityDescription = getLocalizedEventDescription(event, lang);
  const localizedVenue =
    getLocalizedEventVenue(event, lang) ||
    (lang === 'hi'
      ? 'श्री देवेन्द्र धाम, सेलिब्रेशन मॉल के सामने, उदयपुर, राजस्थान'
      : EVENT_VENUE_DISPLAY);
  const localizedPaintingThemes = getLocalizedPaintingThemes(event.painting_themes, lang);
  const localizedRules = getLocalizedEventRules(event.rules || [], lang);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#FFFDF9] rounded-t-3xl sm:rounded-3xl max-w-2xl w-full border border-amber-200/80 shadow-2xl overflow-hidden my-0 sm:my-6 h-[92dvh] sm:h-auto sm:max-h-[90vh] flex flex-col">
        <div
          className={`h-2 w-full bg-gradient-to-r ${theme.accentBar} shrink-0`}
          aria-hidden="true"
        />
        {/* Sticky Header */}
        <div
          className={`px-4 py-4 sm:px-6 sm:py-5 border-b border-amber-100 ${theme.modalAccentBg} flex items-start justify-between gap-3 shrink-0`}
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
              id="quick-view-modal-title"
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
            aria-label={t.quickViewCloseAria}
            className="min-w-[44px] min-h-[44px] -mr-1.5 -mt-1 flex items-center justify-center rounded-xl text-slate-600 hover:bg-white/80 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Information & Rules Body (Strictly Read-Only) */}
        <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-5 flex-1 min-w-0">
          {/* Date, Timing & Venue */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-white p-4 rounded-2xl border border-amber-200/80 shadow-xs">
            <div className="flex items-start gap-2.5 min-w-0">
              <Calendar className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <span className="block text-xs text-slate-500">{t.quickViewEventDate}</span>
                <span className="font-semibold text-slate-900 break-words">
                  {formatEventDateWithWeekday(event.event_date, lang)}
                </span>
              </div>
            </div>

            {event.reporting_time ? (
              <>
                <div className="flex items-start gap-2.5 min-w-0">
                  <Clock className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <span className="block text-xs text-slate-500">{t.quickViewReportingTime}</span>
                    <span className="font-semibold text-slate-900">
                      {formatTime12h(event.reporting_time, lang)}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 min-w-0">
                  <Clock className="w-4 h-4 text-sky-600 mt-0.5 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <span className="block text-xs text-slate-500">
                      {t.quickViewCompetitionStartTime}
                    </span>
                    <span className="font-semibold text-slate-900">
                      {`${formatTime12h(event.start_time, lang)} ${t.onwardsSuffix}`}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex items-start gap-2.5 min-w-0">
                <Clock className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <span className="block text-xs text-slate-500">{t.quickViewStartTime}</span>
                  <span className="font-semibold text-slate-900">
                    {`${formatTime12h(event.start_time, lang)} ${t.onwardsSuffix}`}
                  </span>
                </div>
              </div>
            )}

            <div className={`flex items-start gap-2.5 min-w-0 ${event.reporting_time ? '' : 'sm:col-span-2'}`}>
              <MapPin className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <span className="block text-xs text-slate-500">{t.quickViewVenue}</span>
                <span className="font-semibold text-slate-900 break-words">
                  {localizedVenue}
                </span>
              </div>
            </div>
          </div>

          {/* Eligible Age Group & DOB Criteria */}
          {event.age_categories.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                <h3 className="font-display text-sm font-bold text-slate-900">
                  {t.quickViewAgeGroupHeading}
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {event.age_categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="p-3 rounded-xl border border-teal-200/70 bg-teal-50/40 text-xs space-y-0.5"
                  >
                    <div className="font-semibold text-slate-900">
                      {getLocalizedCategoryName(cat.category_name, lang)}
                    </div>
                    <div className="text-slate-600">
                      {t.quickViewDobPrefix} {formatReadableDate(cat.dob_start, lang)} {t.quickViewTo}{' '}
                      {formatReadableDate(cat.dob_end, lang)} {t.quickViewInclusive}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Event Description & Activity Information */}
          {activityDescription && (
            <div className="space-y-1.5">
              <h3 className="font-display text-sm font-bold text-slate-900">
                {t.quickViewDescriptionHeading}
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line break-words">
                {activityDescription}
              </p>
            </div>
          )}

          {/* Performance Categories (One Minute Performance) */}
          {event.performance_categories && event.performance_categories.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="font-display text-sm font-bold text-slate-900">
                {t.quickViewPerformanceCategoriesHeading}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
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

          {/* Painting Themes & Suggested Topics (Rangotsav) */}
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

          {/* Complete Rules & Guidelines */}
          <section
            aria-labelledby="quick-view-rules-heading"
            className="p-4 sm:p-5 rounded-2xl bg-amber-50/75 border border-amber-200 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h3
                id="quick-view-rules-heading"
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
                    key={`${event.id}-qv-rule-${idx}`}
                    className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed"
                  >
                    <span
                      aria-hidden="true"
                      className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-white border border-amber-300 text-xs font-bold text-amber-900 shrink-0 mt-0.5 tabular-nums"
                    >
                      {idx + 1}
                    </span>
                    <div className="flex-1 min-w-0 whitespace-pre-line break-words">
                      {rule}
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-slate-600">
                {t.quickViewRulesSoon}
              </p>
            )}
          </section>

          <p className="text-xs text-slate-700 bg-sky-50/70 border border-sky-200/80 rounded-xl px-4 py-3">
            {t.quickViewInfoNotice}
          </p>
        </div>

        {/* Sticky Footer with Simple Close Button (No Registration Action Inside Quick View) */}
        <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-t border-amber-100 bg-white flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-6 min-h-[44px] py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-rose-600 transition-colors cursor-pointer"
          >
            {t.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
