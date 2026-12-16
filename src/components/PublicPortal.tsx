import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  Lock,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  getLocalizedCategoryName,
  getLocalizedEventHeadline,
  getLocalizedEventName,
  getLocalizedEventSubLines,
  getLocalizedEventVenue,
} from '../i18n/eventContent';
import type {
  PortalBootstrapResponse,
  PortalEvent,
  RegistrationConfirmation,
} from '../types/portal';
import {
  calculateAgeOnEventDate,
  checkEventEligibility,
  EVENT_VENUE_DISPLAY,
  formatEventAgeSummary,
  formatFullDate,
  formatReadableDate,
  formatTime12h,
} from '../utils/eligibility';
import { getEventIllustration, HERO_ILLUSTRATION } from '../utils/illustrations';
import { DobSelector } from './DobSelector';
import { EventQuickViewModal } from './EventQuickViewModal';
import { RegistrationModal } from './RegistrationModal';

interface PublicPortalProps {
  portalData: PortalBootstrapResponse | null;
  loading: boolean;
  onRefresh: () => void;
  onOpenReceiptLookup: () => void;
  onGoToAdmin: () => void;
}

export function PublicPortal({
  portalData,
  loading,
  onRefresh,
  onOpenReceiptLookup,
  onGoToAdmin,
}: PublicPortalProps) {
  const { lang, t, localizeError } = useLanguage();
  const [childDob, setChildDob] = useState('');
  const [quickViewEvent, setQuickViewEvent] = useState<PortalEvent | null>(null);
  const [activeEvent, setActiveEvent] = useState<PortalEvent | null>(null);
  const [lastConfirmation, setLastConfirmation] =
    useState<RegistrationConfirmation | null>(null);

  const events = useMemo(() => portalData?.events || [], [portalData]);

  const ageCalc = useMemo(
    () => (childDob ? calculateAgeOnEventDate(childDob, undefined, lang) : null),
    [childDob, lang]
  );

  const eligibleResults = useMemo(() => {
    if (!childDob || !ageCalc?.isValidChildDob) return [];
    return events
      .map((ev) => ({
        event: ev,
        eligibility: checkEventEligibility(ev, childDob, lang),
      }))
      .filter((item) => item.eligibility.eligible);
  }, [events, childDob, ageCalc, lang]);

  const eligibleSummaryNames = useMemo(
    () =>
      eligibleResults
        .map(({ event }) => getLocalizedEventHeadline(event, lang))
        .join(', '),
    [eligibleResults, lang]
  );

  const fullVenueLabel =
    lang === 'hi'
      ? 'श्री देवेन्द्र धाम, सेलिब्रेशन मॉल के सामने, उदयपुर, राजस्थान'
      : EVENT_VENUE_DISPLAY;

  return (
    <div className="bg-white overflow-x-clip">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10 sm:pt-10 sm:pb-14 lg:pt-14 lg:pb-16">
        <div className="grid lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col justify-center space-y-5 sm:space-y-6 min-w-0"
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5 text-rose-700 font-semibold">
                <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
                {t.heroDates}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-teal-600 shrink-0" aria-hidden="true" />
                {t.heroLocationShort}
              </span>
            </div>

            <h1
              className="font-display font-extrabold tracking-tight text-slate-900 leading-[1.08] text-balance"
              style={{ fontSize: 'clamp(1.85rem, 4vw, 3.75rem)' }}
            >
              {t.heroTitle}
            </h1>

            <p className="text-sm sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              {t.heroDescriptionBeforeVenue}{' '}
              <span className="font-semibold text-slate-900">{fullVenueLabel}</span>.{' '}
              {t.heroDescriptionAfterVenue}
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4 pt-1">
              <a
                href="#eligibility"
                className="inline-flex items-center justify-center gap-2 px-4 sm:px-6 min-h-[44px] py-3 rounded-2xl bg-rose-600 text-white text-sm sm:text-base font-semibold hover:bg-rose-700 transition-colors shadow-sm w-full sm:w-auto text-center"
              >
                <span>{t.heroPrimaryCta}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={onOpenReceiptLookup}
                className="inline-flex items-center justify-center px-4 min-h-[44px] py-3 rounded-2xl border border-slate-200 sm:border-transparent text-sm font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer w-full sm:w-auto"
              >
                {t.heroSecondaryCta}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-4 pt-4 border-t border-slate-200 max-w-lg">
              <div className="min-w-0">
                <span className="block text-[11px] sm:text-xs text-slate-500">
                  {t.heroStatDatesLabel}
                </span>
                <span className="font-display font-bold text-slate-900 text-xs sm:text-base leading-tight block mt-0.5 break-words">
                  {t.heroStatDatesValue}
                </span>
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] sm:text-xs text-slate-500">
                  {t.heroStatCategoriesLabel}
                </span>
                <span className="font-display font-bold text-slate-900 text-xs sm:text-base leading-tight tabular-nums block mt-0.5">
                  {events.length} {t.heroStatEventsSuffix}
                </span>
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] sm:text-xs text-slate-500">
                  {t.heroStatVenueLabel}
                </span>
                <span className="font-display font-bold text-slate-900 text-xs sm:text-base leading-tight block mt-0.5 break-words">
                  {t.heroStatVenueValue}
                </span>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <div className="relative h-full min-h-[200px] sm:min-h-[340px] rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-200 bg-gradient-to-br from-amber-50 via-rose-50 to-teal-50 shadow-sm">
              <img
                src={HERO_ILLUSTRATION}
                alt={t.heroImageAlt}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Setup / Connection Error Notice */}
      {portalData && (portalData.apiReachable === false || !portalData.configured || !portalData.tablesReady) && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
          <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <Info className="w-5 h-5 text-amber-700 mt-0.5 shrink-0" />
              <div className="text-sm text-amber-950 min-w-0">
                <p className="font-semibold">
                  {portalData.apiReachable === false
                    ? t.apiFailedTitle
                    : !portalData.configured
                      ? t.dbPendingTitle
                      : portalData.missingTables.length > 0
                        ? t.dbAwaitingTablesTitle
                        : t.dbErrorTitle}
                </p>
                <p className="text-amber-800 mt-0.5 break-words">
                  {portalData.apiReachable === false
                    ? localizeError(portalData.setupError) || t.apiFailedDefaultMsg
                    : !portalData.configured
                      ? localizeError(portalData.setupError) || t.dbPendingDefaultMsg
                      : portalData.missingTables.length > 0
                        ? `${t.missingTablesPrefix} ${portalData.missingTables.join(', ')}.`
                        : localizeError(portalData.setupError) || t.dbQueryErrorDefault}
                </p>
              </div>
            </div>
            {portalData.apiReachable === false ? (
              <button
                type="button"
                onClick={onRefresh}
                className="w-full sm:w-auto px-4 min-h-[44px] py-2 rounded-xl bg-amber-900 text-white text-xs font-semibold hover:bg-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.retryConnection}
              </button>
            ) : (
              <button
                type="button"
                onClick={onGoToAdmin}
                className="w-full sm:w-auto px-4 min-h-[44px] py-2 rounded-xl bg-amber-900 text-white text-xs font-semibold hover:bg-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.openAdminSetup}
              </button>
            )}
          </div>
        </section>
      )}

      {lastConfirmation && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
          <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
              <div className="text-sm min-w-0">
                <p className="font-semibold text-slate-900 break-words">
                  {t.regConfirmedBanner}{' '}
                  {lastConfirmation.participant.participant_name} (
                  <span className="font-mono">
                    {lastConfirmation.registration.registration_code}
                  </span>
                  )
                </p>
                <p className="text-slate-600 break-words">
                  {getLocalizedEventName(lastConfirmation.event, lang)} ·{' '}
                  {t.regConfirmedBannerHint}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Step 01: Explore Mela Events (Quick View Only, No Registration Buttons) */}
      <section
        id="categories"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 scroll-mt-16 sm:scroll-mt-20"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-6 sm:mb-8">
          <div>
            <span className="text-xs font-semibold text-teal-700">
              {t.step01Label}
            </span>
            <h2 className="font-display text-xl sm:text-3xl font-bold text-slate-900 mt-1">
              {t.step01Title}
            </h2>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="rounded-2xl sm:rounded-3xl border border-slate-200 overflow-hidden bg-white animate-pulse"
              >
                <div className="aspect-[16/10] sm:aspect-[4/3] w-full bg-slate-100" />
                <div className="p-4 sm:p-5 space-y-3">
                  <div className="h-3 bg-slate-100 rounded w-1/2" />
                  <div className="h-5 bg-slate-100 rounded w-3/4" />
                  <div className="h-3 bg-slate-100 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-slate-50/60 p-6 sm:p-10 text-center space-y-3">
            <Sparkles className="w-8 h-8 text-amber-500 mx-auto" />
            <h3 className="font-display text-xl font-bold text-slate-900">
              {portalData?.apiReachable === false
                ? t.unableToLoadEvents
                : portalData && !portalData.configured
                  ? t.dbCredsRequired
                  : portalData && !portalData.tablesReady
                    ? t.dbErrorTitle
                    : t.noEventsPublished}
            </h3>
            <p className="text-sm text-slate-600 max-w-lg mx-auto">
              {portalData?.apiReachable === false
                ? localizeError(portalData.setupError) || t.apiFailedDefaultMsg
                : portalData && !portalData.configured
                  ? localizeError(portalData.setupError) || t.dbCredsInstructions
                  : portalData && !portalData.tablesReady
                    ? localizeError(portalData.setupError) ||
                      (portalData.missingTables.length > 0
                        ? `${t.missingTablesPrefix} ${portalData.missingTables.join(', ')}.`
                        : t.dbQueryErrorDefault)
                    : t.noEventsDatabase}
            </p>
            <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
              <button
                type="button"
                onClick={onRefresh}
                className="px-5 min-h-[44px] py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {t.retryConnection}
              </button>
              <button
                type="button"
                onClick={onGoToAdmin}
                className="px-5 min-h-[44px] py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
              >
                {t.organisingCommitteeLogin}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {events.map((ev, index) => {
              const imgSrc = getEventIllustration(ev.id, index);
              const localizedTitle = getLocalizedEventName(ev, lang);

              return (
                <article
                  key={ev.id}
                  className="group rounded-2xl sm:rounded-3xl border border-slate-200 hover:border-slate-300 transition-all overflow-hidden flex flex-col bg-white shadow-xs hover:shadow-md min-w-0"
                >
                  <div className="aspect-[16/10] sm:aspect-[4/3] w-full bg-slate-50 overflow-hidden border-b border-slate-100">
                    <img
                      src={imgSrc}
                      alt={localizedTitle}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3.5 min-w-0">
                    <div className="min-w-0">
                      <div className="text-xs text-slate-500 mb-1 tabular-nums">
                        <span>{formatReadableDate(ev.event_date, lang)}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono">{ev.id_prefix}</span>
                      </div>
                      <h3 className="font-display text-lg font-bold text-slate-900 break-words">
                        {localizedTitle}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                        {formatEventAgeSummary(ev, lang)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setQuickViewEvent(ev)}
                      className="w-full sm:w-auto self-start inline-flex items-center justify-center gap-1.5 px-4 min-h-[44px] py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-900 hover:text-white hover:border-slate-900 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
                    >
                      <span>{t.quickViewAction}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Step 02: Automatic Eligibility Check + Direct Eligibility Results */}
      <section
        id="eligibility"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16 sm:pt-8 sm:pb-20 scroll-mt-16 sm:scroll-mt-20 space-y-6"
      >
        <div className="rounded-2xl sm:rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50/70 via-white to-rose-50/40 p-4 sm:p-8 shadow-xs">
          <div className="grid lg:grid-cols-12 gap-5 sm:gap-6 items-center">
            <div className="lg:col-span-6 space-y-2 min-w-0">
              <span className="text-xs font-semibold text-rose-700">
                {t.step02Label}
              </span>
              <h2 className="font-display text-xl sm:text-3xl font-bold text-slate-900">
                {t.step02Title}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {t.step02DescriptionBeforeBrand}{' '}
                <span className="font-semibold text-slate-900">{t.brandName}</span>{' '}
                {t.step02DescriptionAfterBrand}
              </p>
            </div>

            <div className="lg:col-span-6 space-y-3 min-w-0">
              <DobSelector
                idPrefix="dob-checker"
                label={t.childDobLabel}
                value={childDob}
                onChange={setChildDob}
                showClearButton
                alwaysShowClearButton
                accent="amber"
              />

              {ageCalc && (
                <div
                  className={`p-3.5 rounded-xl border text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2 min-w-0 ${
                    ageCalc.isValidChildDob
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  {ageCalc.isValidChildDob ? (
                    <>
                      <div className="min-w-0 break-words">
                        <span className="font-semibold">{t.calculatedAgeLabel}</span>{' '}
                        <span className="tabular-nums">{ageCalc.formatted}</span>
                      </div>
                      <span className="font-semibold text-emerald-700 min-w-0 break-words">
                        {eligibleResults.length > 0
                          ? `${t.eligibleForPrefix} ${eligibleSummaryNames}`
                          : t.noEligibleEventForDob}
                      </span>
                    </>
                  ) : (
                    <span className="break-words">{ageCalc.validationMessage}</span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Direct Eligibility Results Immediately Below DOB Input */}
        {childDob && ageCalc?.isValidChildDob && events.length > 0 && (
          <div aria-live="polite" className="space-y-4">
            <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900">
              {t.eligibilityResultHeading}
            </h3>

            {eligibleResults.length === 0 ? (
              <div className="rounded-2xl sm:rounded-3xl border border-slate-200 bg-slate-50/70 p-6 sm:p-8 text-center space-y-2">
                <p className="font-display text-base sm:text-lg font-semibold text-slate-900">
                  {t.noEventAvailableForDob}
                </p>
                <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
                  {t.noEventAvailableForDobHint}
                </p>
              </div>
            ) : (
              <div
                className={`grid gap-4 sm:gap-6 ${
                  eligibleResults.length > 1 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
                }`}
              >
                {eligibleResults.map(({ event, eligibility }) => {
                  const headlineName = getLocalizedEventHeadline(event, lang);
                  const subLines = getLocalizedEventSubLines(event, lang);
                  const localizedVenue = getLocalizedEventVenue(event, lang);
                  const timeDisplay = event.reporting_time
                    ? `${t.reportingLabel} ${formatTime12h(event.reporting_time, lang)} · ${formatTime12h(event.start_time, lang)} ${t.onwardsSuffix}`
                    : `${formatTime12h(event.start_time, lang)} ${t.onwardsSuffix}`;

                  return (
                    <article
                      key={event.id}
                      className="rounded-2xl sm:rounded-3xl border border-emerald-200 bg-white p-4 sm:p-7 shadow-xs flex flex-col justify-between gap-5 min-w-0"
                    >
                      <div className="space-y-4 min-w-0">
                        {/* Prominent Green Eligibility Header with Event Name */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 pb-3 border-b border-slate-100">
                          <div className="inline-flex items-start sm:items-center gap-2 text-emerald-700 font-semibold text-sm sm:text-base min-w-0">
                            <CheckCircle2
                              className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5 sm:mt-0"
                              aria-hidden="true"
                            />
                            <span className="leading-snug break-words">
                              {t.eligibleForPrefix} {headlineName}
                            </span>
                          </div>
                          {eligibility.matchingCategory && (
                            <span className="text-xs font-semibold text-slate-600 pl-7 sm:pl-0">
                              {getLocalizedCategoryName(
                                eligibility.matchingCategory.category_name,
                                lang
                              )}
                            </span>
                          )}
                        </div>

                        {/* Event Title / Tagline */}
                        <div className="space-y-1 min-w-0">
                          {subLines.map((line, i) => (
                            <p
                              key={i}
                              className={
                                i === 0
                                  ? 'font-display text-lg sm:text-2xl font-bold text-slate-900 leading-snug break-words'
                                  : 'text-xs sm:text-sm font-semibold tracking-wide text-rose-700 break-words'
                              }
                            >
                              {line}
                            </p>
                          ))}
                        </div>

                        {/* Date, Time & Venue */}
                        <div className="space-y-2 text-sm text-slate-700 pt-1">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <Calendar className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
                            <span className="min-w-0 break-words">
                              <span className="font-semibold text-slate-900">{t.dateLabel}</span>{' '}
                              {formatFullDate(event.event_date, lang)}
                            </span>
                          </div>
                          <div className="flex items-start gap-2.5 min-w-0">
                            <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                            <span className="min-w-0 break-words">
                              <span className="font-semibold text-slate-900">{t.timeLabel}</span>{' '}
                              {timeDisplay}
                            </span>
                          </div>
                          <div className="flex items-start gap-2.5 min-w-0">
                            <MapPin className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" aria-hidden="true" />
                            <span className="min-w-0 break-words">
                              <span className="font-semibold text-slate-900">{t.venueLabel}</span>{' '}
                              {localizedVenue || fullVenueLabel}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Immediate Registration Action */}
                      <div className="pt-2 space-y-2.5">
                        {!event.registration_open && (
                          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                            <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{t.registrationClosed}</span>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => setActiveEvent(event)}
                          className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 min-h-[48px] sm:min-h-[44px] py-3 sm:py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                            event.registration_open
                              ? 'bg-slate-900 text-white hover:bg-rose-600'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          <span>
                            {event.registration_open
                              ? t.viewDetailsAndRegister
                              : t.viewEventDetails}
                          </span>
                          <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Quiet Venue & Committee Footer */}
      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-6">
          <div className="space-y-1 min-w-0">
            <p className="font-display text-lg font-bold text-slate-900">
              {t.brandName}
            </p>
            <p className="text-xs sm:text-sm text-slate-600 break-words">
              {t.footerSummary}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600">
            <button
              type="button"
              onClick={onOpenReceiptLookup}
              className="hover:text-slate-900 font-medium cursor-pointer min-h-[44px] inline-flex items-center"
            >
              {t.footerFindReceipt}
            </button>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                onGoToAdmin();
              }}
              className="hover:text-slate-900 hover:underline underline-offset-4 font-medium min-h-[44px] inline-flex items-center transition-colors"
            >
              {t.footerAdminLogin}
            </a>
          </div>
        </div>
      </footer>

      {/* Read-Only Quick View Modal (Information & Rules Only) */}
      <EventQuickViewModal
        event={quickViewEvent}
        onClose={() => setQuickViewEvent(null)}
      />

      {/* Official Registration Window (Opened from Eligible Result Card) */}
      {activeEvent && (
        <RegistrationModal
          key={activeEvent.id}
          event={activeEvent}
          initialDob={childDob}
          onClose={() => setActiveEvent(null)}
          onSuccess={(conf) => {
            setLastConfirmation(conf);
            onRefresh();
          }}
        />
      )}
    </div>
  );
}
