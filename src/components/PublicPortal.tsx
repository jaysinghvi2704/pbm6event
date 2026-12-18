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
  Phone,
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
  formatEventDateWithWeekday,
  formatTime12h,
} from '../utils/eligibility';
import {
  getEventIllustration,
  getEventTheme,
  HERO_ILLUSTRATION,
} from '../utils/illustrations';
import {
  CarnivalBuntingSvg,
  EligibilityConfettiBurst,
  FloatingBalloonsCluster,
  FreeEntryTag,
} from './CarnivalDecor';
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
    <div className="bg-[#FFFDF7] overflow-x-clip">
      {/* Carnival Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#FFF6E0] via-[#FFFDF7] to-[#ECF9FF] border-b border-amber-200/70">
        {/* Subtle decorative bunting & floating balloons (desktop/tablet accents) */}
        <CarnivalBuntingSvg className="w-full h-7 sm:h-9 opacity-90" />
        <FloatingBalloonsCluster className="hidden lg:block absolute right-6 top-6 w-24 h-28 opacity-85" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-10 sm:pt-7 sm:pb-14 lg:pt-10 lg:pb-16 relative">
          <div className="grid lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col justify-center space-y-4 sm:space-y-5 min-w-0"
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs sm:text-sm font-semibold text-slate-700">
                <FreeEntryTag size="md" />
                <span className="inline-flex items-center gap-1.5 text-rose-700">
                  <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.heroDates}</span>
                </span>
                <span aria-hidden="true" className="text-amber-500">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 text-teal-800">
                  <MapPin className="w-4 h-4 text-teal-600 shrink-0" aria-hidden="true" />
                  <span className="break-words">{t.heroLocationShort}</span>
                </span>
              </div>

              <div className="space-y-2">
                <p className="text-sm sm:text-base font-semibold text-purple-700 leading-snug">
                  {t.heroJoyfulTagline}
                </p>
                <h1
                  className="font-display font-extrabold tracking-tight text-slate-900 leading-[1.06] text-balance"
                  style={{ fontSize: 'clamp(2rem, 4.3vw, 3.85rem)' }}
                >
                  {t.heroTitle}
                </h1>
              </div>

              <p className="text-sm sm:text-base lg:text-lg text-slate-700 leading-relaxed max-w-xl">
                {t.heroDescriptionBeforeVenue}{' '}
                <span className="font-semibold text-slate-900">{fullVenueLabel}</span>.{' '}
                {t.heroDescriptionAfterVenue}
              </p>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
                <a
                  href="#categories"
                  className="inline-flex items-center justify-center gap-2 px-5 min-h-[46px] py-3 rounded-2xl bg-gradient-to-r from-rose-600 to-orange-500 text-white text-sm sm:text-base font-semibold hover:from-rose-700 hover:to-orange-600 transition-all shadow-sm w-full sm:w-auto text-center"
                >
                  <span>{t.heroExploreEventsCta}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>
                <a
                  href="#eligibility"
                  className="inline-flex items-center justify-center gap-2 px-5 min-h-[46px] py-3 rounded-2xl border border-teal-300 bg-white text-teal-900 text-sm sm:text-base font-semibold hover:bg-teal-50 transition-colors w-full sm:w-auto text-center"
                >
                  <span>{t.heroPrimaryCta}</span>
                </a>
                <button
                  type="button"
                  onClick={onOpenReceiptLookup}
                  className="inline-flex items-center justify-center px-3.5 min-h-[44px] py-2.5 rounded-2xl text-sm font-semibold text-purple-800 hover:text-purple-950 hover:bg-purple-50 transition-colors cursor-pointer w-full sm:w-auto"
                >
                  {t.heroSecondaryCta}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-3 sm:gap-5 pt-4 border-t border-amber-200/80 max-w-lg">
                <div className="min-w-0">
                  <span className="block text-[11px] sm:text-xs font-medium text-slate-500">
                    {t.heroStatDatesLabel}
                  </span>
                  <span className="font-display font-bold text-rose-700 text-xs sm:text-base leading-tight block mt-0.5 break-words">
                    {t.heroStatDatesValue}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="block text-[11px] sm:text-xs font-medium text-slate-500">
                    {t.heroStatCategoriesLabel}
                  </span>
                  <span className="font-display font-bold text-sky-700 text-xs sm:text-base leading-tight tabular-nums block mt-0.5">
                    {events.length} {t.heroStatEventsSuffix}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="block text-[11px] sm:text-xs font-medium text-slate-500">
                    {t.heroStatVenueLabel}
                  </span>
                  <span className="font-display font-bold text-teal-800 text-xs sm:text-base leading-tight block mt-0.5 break-words">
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
              <div className="relative h-full min-h-[210px] sm:min-h-[340px] rounded-2xl sm:rounded-3xl overflow-hidden border-2 border-amber-200/90 bg-gradient-to-br from-amber-50 via-rose-50 to-sky-50 shadow-md">
                <img
                  src={HERO_ILLUSTRATION}
                  alt={t.heroImageAlt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Setup / Connection Error Notice */}
      {portalData && (portalData.apiReachable === false || !portalData.configured || !portalData.tablesReady) && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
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
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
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
            <button
              type="button"
              onClick={onOpenReceiptLookup}
              className="w-full sm:w-auto px-4 min-h-[40px] py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.navFindReceipt}
            </button>
          </div>
        </section>
      )}

      {/* Step 01: Explore Mela Events (Quick View Only, No Registration Buttons) */}
      <section
        id="categories"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8 sm:pt-12 sm:pb-10 scroll-mt-16 sm:scroll-mt-20"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-6 sm:mb-8">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs sm:text-sm font-bold text-teal-700">
                {t.step01Label}
              </span>
              <FreeEntryTag size="sm" />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 mt-1 text-balance">
              {t.step01Title}
            </h2>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="rounded-3xl border border-amber-200/70 overflow-hidden bg-white animate-pulse"
              >
                <div className="aspect-[4/3] w-full bg-amber-100/50" />
                <div className="p-4 sm:p-5 space-y-3">
                  <div className="h-3 bg-slate-100 rounded w-1/2" />
                  <div className="h-5 bg-slate-100 rounded w-3/4" />
                  <div className="h-3 bg-slate-100 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-3xl border border-amber-200 bg-amber-50/40 p-6 sm:p-10 text-center space-y-3">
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
                className="px-5 min-h-[44px] py-2.5 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 transition-colors cursor-pointer"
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {events.map((ev, index) => {
              const imgSrc = getEventIllustration(ev.id, index);
              const theme = getEventTheme(ev.id, index);
              const localizedTitle = getLocalizedEventName(ev, lang);

              return (
                <motion.article
                  key={ev.id}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{
                    duration: 0.35,
                    delay: index * 0.05,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={`group rounded-3xl border ${theme.cardBorder} ${theme.cardSurface} transition-all duration-200 overflow-hidden flex flex-col shadow-xs hover:shadow-md hover:-translate-y-0.5 min-w-0`}
                >
                  <div
                    className={`h-1.5 w-full bg-gradient-to-r ${theme.accentBar}`}
                    aria-hidden="true"
                  />
                  <div
                    className={`aspect-[4/3] w-full ${theme.imageBg} overflow-hidden border-b border-amber-100/80`}
                  >
                    <img
                      src={imgSrc}
                      alt={localizedTitle}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4 min-w-0">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
                        <span className={`font-mono text-xs font-bold ${theme.eyebrowText}`}>
                          {ev.id_prefix}
                        </span>
                        <FreeEntryTag size="xs" />
                      </div>
                      <div className="text-xs text-slate-700 mb-1.5 font-semibold">
                        <span>{formatEventDateWithWeekday(ev.event_date, lang)}</span>
                      </div>
                      <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 leading-snug break-words">
                        {localizedTitle}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                        {formatEventAgeSummary(ev, lang)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setQuickViewEvent(ev)}
                      className={`w-full sm:w-auto self-start inline-flex items-center justify-center gap-1.5 px-4 min-h-[44px] py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${theme.actionButton}`}
                    >
                      <span>{t.quickViewAction}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </section>

      {/* Step 02: Automatic Eligibility Check + Celebratory Eligible Results */}
      <section
        id="eligibility"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-16 sm:pt-6 sm:pb-20 scroll-mt-16 sm:scroll-mt-20 space-y-6"
      >
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="relative overflow-hidden rounded-3xl border-2 border-amber-200/90 bg-gradient-to-br from-[#FFF8E2] via-[#FFFDF8] to-[#ECFDF8] p-4 sm:p-8 shadow-sm"
        >
          {/* Subtle confetti burst on successful eligible DOB detection */}
          {childDob && ageCalc?.isValidChildDob && eligibleResults.length > 0 && (
            <EligibilityConfettiBurst burstKey={`${childDob}-${eligibleResults.length}`} />
          )}

          <div className="grid lg:grid-cols-12 gap-5 sm:gap-8 items-center relative z-20">
            <div className="lg:col-span-5 space-y-2.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs sm:text-sm font-bold text-rose-700">
                  {t.step02Label}
                </span>
                <FreeEntryTag size="xs" />
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight text-balance">
                {t.step02Title}
              </h2>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                {t.step02DescriptionBeforeBrand}{' '}
                <span className="font-semibold text-slate-900">{t.brandName}</span>{' '}
                {t.step02DescriptionAfterBrand}
              </p>
            </div>

            <div className="lg:col-span-7 space-y-3.5 min-w-0 bg-white/90 rounded-2xl border border-amber-200/80 p-4 sm:p-5 shadow-xs">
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
                      ? 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  {ageCalc.isValidChildDob ? (
                    <>
                      <div className="min-w-0 break-words">
                        <span className="font-semibold">{t.calculatedAgeLabel}</span>{' '}
                        <span className="tabular-nums font-bold">{ageCalc.formatted}</span>
                      </div>
                      <span className="font-semibold text-emerald-700 min-w-0 break-words">
                        {eligibleResults.length > 0
                          ? `${t.eligibleForPrefix} ${eligibleSummaryNames}`
                          : t.noEligibleEventForDob}
                      </span>
                    </>
                  ) : (
                    <span className="break-words font-medium">{ageCalc.validationMessage}</span>
                  )}
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* Direct Eligibility Results Immediately Below DOB Input */}
        {childDob && ageCalc?.isValidChildDob && events.length > 0 && (
          <div aria-live="polite" className="space-y-4">
            <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
              {t.eligibilityResultHeading}
            </h3>

            {eligibleResults.length === 0 ? (
              <div className="rounded-3xl border border-amber-200 bg-amber-50/50 p-6 sm:p-8 text-center space-y-2">
                <p className="font-display text-base sm:text-lg font-bold text-slate-900">
                  {t.noEventAvailableForDob}
                </p>
                <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
                  {t.noEventAvailableForDobHint}
                </p>
              </div>
            ) : (
              <div
                className={`grid gap-5 sm:gap-6 ${
                  eligibleResults.length > 1 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
                }`}
              >
                {eligibleResults.map(({ event, eligibility }, idx) => {
                  const headlineName = getLocalizedEventHeadline(event, lang);
                  const subLines = getLocalizedEventSubLines(event, lang);
                  const localizedVenue = getLocalizedEventVenue(event, lang);
                  const theme = getEventTheme(event.id, idx);
                  const timeDisplay = event.reporting_time
                    ? `${t.reportingLabel} ${formatTime12h(event.reporting_time, lang)} · ${formatTime12h(event.start_time, lang)} ${t.onwardsSuffix}`
                    : `${formatTime12h(event.start_time, lang)} ${t.onwardsSuffix}`;

                  return (
                    <motion.article
                      key={event.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                      className={`rounded-3xl border-2 ${theme.resultBorder} ${theme.resultSurface} overflow-hidden shadow-sm flex flex-col justify-between min-w-0`}
                    >
                      <div
                        className={`h-1.5 w-full bg-gradient-to-r ${theme.accentBar}`}
                        aria-hidden="true"
                      />
                      <div className="p-5 sm:p-7 flex-1 flex flex-col justify-between gap-5 min-w-0">
                        <div className="space-y-4 min-w-0">
                          {/* Celebratory Eligibility Header */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 pb-3 border-b border-amber-100">
                            <div className="inline-flex items-start sm:items-center gap-2 text-emerald-700 font-bold text-sm sm:text-base min-w-0">
                              <CheckCircle2
                                className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5 sm:mt-0"
                                aria-hidden="true"
                              />
                              <span className="leading-snug break-words">
                                {t.eligibleStarPrefix} {headlineName} {t.eligibleStarSuffix}
                              </span>
                            </div>
                            {eligibility.matchingCategory && (
                              <span className="text-xs font-semibold text-slate-600 pl-7 sm:pl-0 shrink-0">
                                {getLocalizedCategoryName(
                                  eligibility.matchingCategory.category_name,
                                  lang
                                )}
                              </span>
                            )}
                          </div>

                          {/* Event Title & Tagline */}
                          <div className="space-y-1 min-w-0">
                            {subLines.map((line, i) => (
                              <p
                                key={i}
                                className={
                                  i === 0
                                    ? 'font-display text-lg sm:text-2xl font-extrabold text-slate-900 leading-snug break-words'
                                    : `text-xs sm:text-sm font-semibold tracking-wide break-words ${theme.eyebrowText}`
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
                                {formatEventDateWithWeekday(event.event_date, lang)}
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
                          <div className="flex flex-wrap items-center gap-3">
                            <button
                              type="button"
                              onClick={() => setActiveEvent(event)}
                              className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 min-h-[48px] sm:min-h-[44px] py-3 sm:py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer shadow-xs ${
                                event.registration_open
                                  ? 'bg-rose-600 text-white hover:bg-rose-700'
                                  : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                              }`}
                            >
                              <span>
                                {event.registration_open
                                  ? t.viewDetailsAndRegister
                                  : t.viewEventDetails}
                              </span>
                              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                            </button>
                            <FreeEntryTag size="sm" />
                          </div>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Carnival Footer */}
      <footer className="relative bg-gradient-to-b from-[#FFF5DF] to-[#FDE9D7] border-t border-amber-200">
        <CarnivalBuntingSvg className="w-full h-6 sm:h-8 opacity-85" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10 sm:pt-8 sm:pb-12 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-2.5 min-w-0">
            <div className="inline-flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="w-8 h-8 rounded-xl bg-gradient-to-br from-rose-500 via-amber-400 to-teal-500 text-white inline-flex items-center justify-center shadow-xs shrink-0"
              >
                <Sparkles className="w-4 h-4" />
              </span>
              <p className="font-display text-xl font-extrabold text-slate-900">
                {t.brandName}
              </p>
            </div>
            <p className="text-xs sm:text-sm font-semibold text-purple-800">
              {t.heroJoyfulTagline}
            </p>
            <p className="text-xs text-slate-600">{t.footerFreeEntryNote}</p>
          </div>

          <div className="md:col-span-4 space-y-2 min-w-0">
            <h3 className="font-display text-sm font-bold text-slate-900">
              {t.footerEventScheduleHeading}
            </h3>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed break-words">
              {t.footerSummary}
            </p>
            <div className="pt-1 space-y-1">
              <p className="font-display text-xs font-bold text-slate-800">
                {t.footerContactHeading}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm font-semibold text-rose-700">
                <a
                  href="tel:+917733977372"
                  className="inline-flex items-center gap-1.5 hover:text-rose-900 hover:underline underline-offset-4 tabular-nums min-h-[36px]"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>7733977372</span>
                </a>
                <a
                  href="tel:+919352508700"
                  className="inline-flex items-center gap-1.5 hover:text-rose-900 hover:underline underline-offset-4 tabular-nums min-h-[36px]"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>9352508700</span>
                </a>
              </div>
            </div>
          </div>

          <div className="md:col-span-3 space-y-2 min-w-0">
            <h3 className="font-display text-sm font-bold text-slate-900">
              {t.footerQuickLinksHeading}
            </h3>
            <div className="flex flex-col items-start gap-1 text-sm text-slate-700">
              <button
                type="button"
                onClick={onOpenReceiptLookup}
                className="hover:text-rose-700 hover:underline underline-offset-4 font-semibold cursor-pointer min-h-[40px] inline-flex items-center transition-colors"
              >
                {t.footerFindReceipt}
              </button>
              <a
                href="/admin"
                onClick={(e) => {
                  e.preventDefault();
                  onGoToAdmin();
                }}
                className="hover:text-slate-900 hover:underline underline-offset-4 font-medium text-slate-600 min-h-[40px] inline-flex items-center transition-colors"
              >
                {t.footerAdminLogin}
              </a>
            </div>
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
