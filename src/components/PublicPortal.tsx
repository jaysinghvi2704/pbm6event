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
  Search,
  Sparkles,
} from 'lucide-react';
import type {
  PortalBootstrapResponse,
  PortalEvent,
  RegistrationConfirmation,
} from '../types/portal';
import {
  calculateAgeOnEventDate,
  checkEventEligibility,
  EVENT_DATES_DISPLAY,
  EVENT_VENUE_DISPLAY,
  formatEventAgeSummary,
  formatReadableDate,
  formatTime12h,
} from '../utils/eligibility';
import { getEventIllustration, HERO_ILLUSTRATION } from '../utils/illustrations';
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
  const [childDob, setChildDob] = useState('');
  const [selectedEventFilter, setSelectedEventFilter] = useState<string>('all');
  const [selectedDay, setSelectedDay] = useState<'all' | '2027-01-09' | '2027-01-10'>('all');
  const [eligibilityFilter, setEligibilityFilter] = useState<'eligible' | 'all'>('eligible');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeEvent, setActiveEvent] = useState<PortalEvent | null>(null);
  const [lastConfirmation, setLastConfirmation] =
    useState<RegistrationConfirmation | null>(null);

  const events = useMemo(() => portalData?.events || [], [portalData]);

  const ageCalc = useMemo(
    () => (childDob ? calculateAgeOnEventDate(childDob) : null),
    [childDob]
  );

  const eventEvaluations = useMemo(() => {
    return events.map((ev) => {
      const eligibility =
        childDob && ageCalc?.isValidChildDob
          ? checkEventEligibility(ev, childDob)
          : null;
      return { event: ev, eligibility };
    });
  }, [events, childDob, ageCalc]);

  const eligibleCount = useMemo(() => {
    if (!childDob || !ageCalc?.isValidChildDob) return 0;
    return eventEvaluations.filter((item) => item.eligibility?.eligible).length;
  }, [eventEvaluations, childDob, ageCalc]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return eventEvaluations.filter(({ event, eligibility }) => {
      if (selectedEventFilter !== 'all' && event.id !== selectedEventFilter) {
        return false;
      }
      if (selectedDay !== 'all' && event.event_date !== selectedDay) {
        return false;
      }
      if (
        childDob &&
        ageCalc?.isValidChildDob &&
        eligibilityFilter === 'eligible' &&
        !eligibility?.eligible
      ) {
        return false;
      }
      if (q) {
        const ageCatsText = event.age_categories
          .map((c) => c.category_name)
          .join(' ')
          .toLowerCase();
        const matches =
          event.name.toLowerCase().includes(q) ||
          event.subtitle.toLowerCase().includes(q) ||
          (event.tagline || '').toLowerCase().includes(q) ||
          event.id_prefix.toLowerCase().includes(q) ||
          ageCatsText.includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [
    eventEvaluations,
    selectedEventFilter,
    selectedDay,
    childDob,
    ageCalc,
    eligibilityFilter,
    searchQuery,
  ]);

  function handleSelectCategoryCard(eventId: string) {
    setSelectedEventFilter((prev) => (prev === eventId ? 'all' : eventId));
    const el = document.getElementById('events');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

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
                {EVENT_DATES_DISPLAY}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-teal-600 shrink-0" aria-hidden="true" />
                Udaipur, Rajasthan
              </span>
            </div>

            <h1
              className="font-display font-extrabold tracking-tight text-slate-900 leading-[1.08] text-balance"
              style={{ fontSize: 'clamp(2rem, 4vw, 3.75rem)' }}
            >
              Pushp Baal Mela 6.0
            </h1>

            <p className="text-sm sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              Two joyful days of creativity, stage talent, and young discovery at{' '}
              <span className="font-semibold text-slate-900">{EVENT_VENUE_DISPLAY}</span>.
              Enter your child’s date of birth below to view every eligible event and register online.
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4 pt-1">
              <a
                href="#eligibility"
                className="inline-flex items-center justify-center gap-2 px-6 min-h-[44px] py-3 rounded-2xl bg-rose-600 text-white text-sm sm:text-base font-semibold hover:bg-rose-700 transition-colors shadow-sm whitespace-nowrap shrink-0 w-full sm:w-auto"
              >
                <span>Check Eligibility & Register</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={onOpenReceiptLookup}
                className="inline-flex items-center justify-center px-4 min-h-[44px] py-3 rounded-2xl border border-slate-200 sm:border-transparent text-sm font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer w-full sm:w-auto"
              >
                Find Existing Receipt
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-4 pt-4 border-t border-slate-200 max-w-lg">
              <div className="min-w-0">
                <span className="block text-[11px] sm:text-xs text-slate-500">Event Dates</span>
                <span className="font-display font-bold text-slate-900 text-xs sm:text-base leading-tight block mt-0.5">
                  9–10 Jan 2027
                </span>
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] sm:text-xs text-slate-500">Categories</span>
                <span className="font-display font-bold text-slate-900 text-xs sm:text-base leading-tight tabular-nums block mt-0.5">
                  {events.length} Events
                </span>
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] sm:text-xs text-slate-500">Venue</span>
                <span className="font-display font-bold text-slate-900 text-xs sm:text-base leading-tight block mt-0.5">
                  Shri Devendra Dham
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
            <div className="relative h-full min-h-[210px] sm:min-h-[340px] rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-200 bg-gradient-to-br from-amber-50 via-rose-50 to-teal-50 shadow-sm">
              <img
                src={HERO_ILLUSTRATION}
                alt="Children celebrating and participating in arts, stage performances, and games at Pushp Baal Mela 6.0 in Udaipur"
                referrerPolicy="no-referrer"
                className="w-full h-full lg:h-full object-cover"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Setup / Connection Error Notice */}
      {portalData && (portalData.apiReachable === false || !portalData.configured || !portalData.tablesReady) && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
          <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-amber-700 mt-0.5 shrink-0" />
              <div className="text-sm text-amber-950">
                <p className="font-semibold">
                  {portalData.apiReachable === false
                    ? 'Backend API connection failed'
                    : !portalData.configured
                      ? 'Database connection pending'
                      : portalData.missingTables.length > 0
                        ? 'Database tables awaiting verification'
                        : 'Database connection error'}
                </p>
                <p className="text-amber-800 mt-0.5">
                  {portalData.apiReachable === false
                    ? portalData.setupError || 'Unable to reach the backend API.'
                    : !portalData.configured
                      ? portalData.setupError ||
                        'Connect your existing Supabase project credentials in environment variables to publish events and accept live registrations.'
                      : portalData.missingTables.length > 0
                        ? `Missing tables: ${portalData.missingTables.join(', ')}.`
                        : portalData.setupError || 'Unable to load events from the database.'}
                </p>
              </div>
            </div>
            {portalData.apiReachable === false ? (
              <button
                type="button"
                onClick={onRefresh}
                className="px-4 min-h-[40px] py-2 rounded-xl bg-amber-900 text-white text-xs font-semibold hover:bg-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Retry Connection
              </button>
            ) : (
              <button
                type="button"
                onClick={onGoToAdmin}
                className="px-4 min-h-[40px] py-2 rounded-xl bg-amber-900 text-white text-xs font-semibold hover:bg-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Admin Setup
              </button>
            )}
          </div>
        </section>
      )}

      {lastConfirmation && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
          <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
              <div className="text-sm">
                <p className="font-semibold text-slate-900">
                  Registration Confirmed: {lastConfirmation.participant.participant_name} (
                  <span className="font-mono">
                    {lastConfirmation.registration.registration_code}
                  </span>
                  )
                </p>
                <p className="text-slate-600">
                  {lastConfirmation.event.name} · You can register your child for another eligible event below.
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Step 1: Child Date of Birth Eligibility Checker */}
      <section
        id="eligibility"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 scroll-mt-16 sm:scroll-mt-20"
      >
        <div className="rounded-2xl sm:rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50/70 via-white to-rose-50/40 p-5 sm:p-8 shadow-xs">
          <div className="grid lg:grid-cols-12 gap-5 sm:gap-6 items-center">
            <div className="lg:col-span-6 space-y-2">
              <span className="text-xs font-semibold text-rose-700">
                Step 01 · Automatic Eligibility Check
              </span>
              <h2 className="font-display text-xl sm:text-3xl font-bold text-slate-900">
                Enter Your Child’s Date of Birth
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Eligibility and age category are calculated automatically against official DOB cutoffs for{' '}
                <span className="font-semibold text-slate-900">Pushp Baal Mela 6.0</span>.
              </p>
            </div>

            <div className="lg:col-span-6 space-y-3 min-w-0">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 min-w-0">
                  <label
                    htmlFor="dob-checker-input"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Child Date of Birth
                  </label>
                  <input
                    id="dob-checker-input"
                    type="date"
                    max="2027-01-08"
                    value={childDob}
                    onChange={(e) => {
                      setChildDob(e.target.value);
                      setEligibilityFilter('eligible');
                    }}
                    className="w-full min-w-0 appearance-none px-4 min-h-[44px] py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-base sm:text-base font-medium focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400"
                  />
                </div>
                {childDob && (
                  <div className="sm:self-end">
                    <button
                      type="button"
                      onClick={() => setChildDob('')}
                      className="w-full sm:w-auto px-4 min-h-[44px] py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Clear DOB
                    </button>
                  </div>
                )}
              </div>

              {ageCalc && (
                <div
                  className={`p-3.5 rounded-xl border text-sm flex flex-wrap items-center justify-between gap-2 ${
                    ageCalc.isValidChildDob
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  {ageCalc.isValidChildDob ? (
                    <>
                      <div>
                        <span className="font-semibold">Calculated Age on 9 Jan 2027:</span>{' '}
                        <span className="tabular-nums">{ageCalc.formatted}</span>
                      </div>
                      <span className="font-semibold text-emerald-700 tabular-nums">
                        {eligibleCount} eligible {eligibleCount === 1 ? 'event' : 'events'}
                      </span>
                    </>
                  ) : (
                    <span>{ageCalc.validationMessage}</span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Four Event Categories */}
      <section
        id="categories"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 scroll-mt-16 sm:scroll-mt-20"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-6 sm:mb-8">
          <div>
            <span className="text-xs font-semibold text-teal-700">
              Step 02 · Four Event Categories
            </span>
            <h2 className="font-display text-xl sm:text-3xl font-bold text-slate-900 mt-1">
              Explore Mela Events
            </h2>
          </div>
          {selectedEventFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedEventFilter('all')}
              className="text-sm font-semibold text-rose-600 hover:text-rose-700 cursor-pointer self-start sm:self-auto min-h-[40px] flex items-center"
            >
              Show All Events
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {events.map((ev, index) => {
            const isSelected = selectedEventFilter === ev.id;
            const imgSrc = getEventIllustration(ev.id, index);

            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => handleSelectCategoryCard(ev.id)}
                className={`group text-left rounded-2xl sm:rounded-3xl border transition-all overflow-hidden flex flex-col cursor-pointer bg-white ${
                  isSelected
                    ? 'border-slate-900 ring-2 ring-slate-900/10 shadow-md'
                    : 'border-slate-200 hover:border-slate-300 shadow-xs hover:shadow-md'
                }`}
              >
                <div className="aspect-[16/10] sm:aspect-[4/3] w-full bg-slate-50 overflow-hidden border-b border-slate-100">
                  <img
                    src={imgSrc}
                    alt={ev.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-500 mb-1 tabular-nums">
                      <span>{formatReadableDate(ev.event_date)}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono">{ev.id_prefix}</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-slate-900 group-hover:text-rose-600 transition-colors">
                      {ev.name}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                      {formatEventAgeSummary(ev)}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-slate-800 inline-flex items-center gap-1 min-h-[28px]">
                    <span>{isSelected ? 'Selected' : 'View Event'}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Events & Registration List */}
      <section
        id="events"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 pb-16 sm:pb-20 scroll-mt-16 sm:scroll-mt-20"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-5 mb-6 sm:mb-8">
          <div>
            <span className="text-xs font-semibold text-blue-700">
              Step 03 · Event Details, Timings & Registration
            </span>
            <h2 className="font-display text-xl sm:text-3xl font-bold text-slate-900 mt-1">
              {childDob && ageCalc?.isValidChildDob && eligibilityFilter === 'eligible'
                ? 'Eligible Events for Your Child'
                : 'Event Schedule & Registration'}
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 w-full lg:w-auto">
            <div className="relative w-full sm:w-56">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search events..."
                aria-label="Search events"
                className="pl-9 pr-3.5 min-h-[44px] sm:min-h-0 py-2 rounded-xl border border-slate-300 text-base sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 w-full"
              />
            </div>

            <div
              role="group"
              aria-label="Filter by event date"
              className="grid grid-cols-3 sm:flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-full sm:w-auto"
            >
              {[
                { id: 'all', label: 'All Days' },
                { id: '2027-01-09', label: '9 Jan' },
                { id: '2027-01-10', label: '10 Jan' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() =>
                    setSelectedDay(tab.id as 'all' | '2027-01-09' | '2027-01-10')
                  }
                  className={`px-3 min-h-[38px] sm:min-h-0 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedDay === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {childDob && ageCalc?.isValidChildDob && (
              <div
                role="group"
                aria-label="Filter by age eligibility"
                className="grid grid-cols-2 sm:flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-full sm:w-auto"
              >
                <button
                  type="button"
                  onClick={() => setEligibilityFilter('eligible')}
                  className={`px-3 min-h-[38px] sm:min-h-0 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    eligibilityFilter === 'eligible'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Eligible Only
                </button>
                <button
                  type="button"
                  onClick={() => setEligibilityFilter('all')}
                  className={`px-3 min-h-[38px] sm:min-h-0 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    eligibilityFilter === 'all'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All Events
                </button>
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="rounded-3xl border border-slate-200 p-6 space-y-4 animate-pulse"
              >
                <div className="h-4 bg-slate-100 rounded w-1/3" />
                <div className="h-6 bg-slate-100 rounded w-3/4" />
                <div className="h-16 bg-slate-100 rounded" />
                <div className="h-10 bg-slate-100 rounded-xl" />
              </div>
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-slate-50/60 p-8 sm:p-10 text-center space-y-3">
            <Sparkles className="w-8 h-8 text-amber-500 mx-auto" />
            <h3 className="font-display text-xl font-bold text-slate-900">
              {portalData?.apiReachable === false
                ? 'Unable to Load Events'
                : portalData && !portalData.configured
                  ? 'Database Credentials Required'
                  : portalData && !portalData.tablesReady
                    ? 'Database Connection Error'
                    : 'No Events Published Yet'}
            </h3>
            <p className="text-sm text-slate-600 max-w-lg mx-auto">
              {portalData?.apiReachable === false
                ? portalData.setupError ||
                  'The backend API could not be reached. Please check your deployment and retry.'
                : portalData && !portalData.configured
                  ? portalData.setupError ||
                    'Set SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY) in server environment variables.'
                  : portalData && !portalData.tablesReady
                    ? portalData.setupError ||
                      (portalData.missingTables.length > 0
                        ? `Missing tables: ${portalData.missingTables.join(', ')}.`
                        : 'Unable to query event data from Supabase.')
                    : 'No events are currently available from the database.'}
            </p>
            <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onRefresh}
                className="px-5 min-h-[44px] py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Retry Connection
              </button>
              <button
                type="button"
                onClick={onGoToAdmin}
                className="px-5 min-h-[44px] py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Organising Committee Login
              </button>
            </div>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-slate-50/60 p-10 text-center space-y-3">
            <h3 className="font-display text-xl font-bold text-slate-900">
              No Matching Events Found
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              {childDob && ageCalc?.isValidChildDob && eligibilityFilter === 'eligible'
                ? 'No events match this date of birth with the current filters. Try viewing all events to check age category cutoffs.'
                : 'Try adjusting your day or search filters.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedEventFilter('all');
                setSelectedDay('all');
                setSearchQuery('');
                setEligibilityFilter('all');
              }}
              className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {filteredEvents.map(({ event, eligibility }) => (
              <article
                key={event.id}
                className="rounded-2xl sm:rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col justify-between gap-4 sm:gap-5 shadow-xs hover:shadow-md transition-shadow min-w-0"
              >
                <div className="space-y-3 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-700">
                      {event.id_prefix}
                    </span>
                    <span className="font-semibold text-slate-700 text-right">
                      {formatEventAgeSummary(event)}
                    </span>
                  </div>

                  <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                    {event.name}
                  </h3>

                  {(event.subtitle || event.tagline) && (
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {(event.id === 'rangotsav' || event.id === 'fancy_dress' || event.id === 'smart_baby') && event.tagline
                        ? `${event.subtitle} — ${event.tagline}`
                        : event.subtitle}
                    </p>
                  )}

                  <div className="space-y-1.5 pt-1 text-xs sm:text-sm text-slate-600">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
                      <span>{formatReadableDate(event.event_date)}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        {event.reporting_time
                          ? `Reporting ${formatTime12h(event.reporting_time)} · Start ${formatTime12h(event.start_time)}`
                          : `Start ${formatTime12h(event.start_time)}`}
                      </span>
                    </div>
                    <div className="flex items-start gap-2 min-w-0">
                      <MapPin className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" aria-hidden="true" />
                      <span className="min-w-0 break-words sm:truncate">
                        {event.venue || 'Shri Devendra Dham'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    {!event.registration_open ? (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600">
                        <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Registration Closed</span>
                      </span>
                    ) : eligibility ? (
                      eligibility.eligible ? (
                        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 min-w-0">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{eligibility.reason}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-start gap-1.5 font-semibold text-rose-700 min-w-0">
                          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                          <span className="break-words">{eligibility.reason}</span>
                        </span>
                      )
                    ) : (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Registration Open</span>
                      </span>
                    )}

                    <span className="text-slate-500 shrink-0 tabular-nums">
                      {event.rules.length}{' '}
                      {event.rules.length === 1 ? 'rule' : 'rules'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveEvent(event)}
                    className={`w-full min-h-[44px] py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                      event.registration_open && (!eligibility || eligibility.eligible)
                        ? 'bg-slate-900 text-white hover:bg-rose-600'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {event.registration_open ? 'View Details & Register' : 'View Event Details'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Quiet Venue & Committee Footer */}
      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-6">
          <div className="space-y-1">
            <p className="font-display text-lg font-bold text-slate-900">
              Pushp Baal Mela 6.0
            </p>
            <p className="text-xs sm:text-sm text-slate-600">
              {EVENT_DATES_DISPLAY} · {EVENT_VENUE_DISPLAY}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600">
            <button
              type="button"
              onClick={onOpenReceiptLookup}
              className="hover:text-slate-900 font-medium cursor-pointer min-h-[44px] inline-flex items-center"
            >
              Find Receipt
            </button>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                onGoToAdmin();
              }}
              className="hover:text-slate-900 hover:underline underline-offset-4 font-medium min-h-[44px] inline-flex items-center transition-colors"
            >
              Organising Committee Login
            </a>
          </div>
        </div>
      </footer>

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
