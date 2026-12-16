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
import type {
  PortalEvent,
  RegistrationConfirmation,
} from '../types/portal';
import {
  calculateAgeOnEventDate,
  checkEventEligibility,
  formatEventAgeSummary,
  formatReadableDate,
  formatTime12h,
} from '../utils/eligibility';
import { downloadRegistrationReceiptPdf } from '../utils/pdfReceipt';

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
  const [participantName, setParticipantName] = useState('');
  const [dob, setDob] = useState(initialDob);
  const [parentName, setParentName] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reviewNotice, setReviewNotice] = useState<string | null>(null);
  const [confirmation, setConfirmation] =
    useState<RegistrationConfirmation | null>(null);

  if (!event) return null;

  const eligibility = dob
    ? checkEventEligibility(event, dob)
    : {
        eligible: false,
        matchingCategory: null,
        reason: 'Please enter the child’s date of birth to verify eligibility.',
        ageSummary: '',
      };
  const ageCalc = dob ? calculateAgeOnEventDate(dob) : null;

  const isCapacityFull =
    typeof event.capacity === 'number' &&
    event.capacity > 0 &&
    event.registration_count >= event.capacity;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!event) return;
    setError(null);
    setReviewNotice(null);

    if (!event.registration_open) {
      setError('Registrations for this event are currently closed.');
      return;
    }

    if (isCapacityFull) {
      setError('All seats for this event have been filled (First Come, First Served).');
      return;
    }

    if (!eligibility.eligible) {
      setError(eligibility.reason || 'Child date of birth is not eligible for this event.');
      return;
    }

    const phoneDigits = mobile.replace(/\D/g, '');
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      setError('Please enter a valid 10-digit mobile number.');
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
          mobile: mobile.trim(),
          address: address.trim(),
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setError(`Server returned an unexpected response (HTTP ${res.status}). Please try again.`);
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to complete registration.');
        return;
      }

      if (data.flaggedForReview) {
        setReviewNotice(
          data.message ||
            'Your registration requires verification. Please contact the organising committee.'
        );
        return;
      }

      const conf = data as RegistrationConfirmation;
      setConfirmation(conf);
      onSuccess(conf);
    } catch {
      setError('Network error while submitting registration. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
    >
      <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-3xl w-full border border-slate-200 shadow-2xl overflow-hidden my-0 sm:my-6 max-h-[92dvh] sm:max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-4 py-4 sm:px-6 sm:py-5 border-b border-slate-100 flex items-start justify-between gap-3 sm:gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
              <span className="font-mono font-semibold text-slate-700">
                {event.id_prefix}
              </span>
              <span aria-hidden="true">·</span>
              <span>{formatEventAgeSummary(event)}</span>
            </div>
            <h2
              id="event-modal-title"
              className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-snug"
            >
              {event.name}
            </h2>
            {event.id === 'fancy_dress' || event.id === 'smart_baby' ? (
              <p className="text-xs sm:text-sm font-medium text-rose-700 mt-0.5">
                {event.subtitle}
                {event.tagline ? ` · ${event.tagline}` : ''}
              </p>
            ) : (
              (event.id === 'rangotsav' ? event.subtitle : event.tagline) && (
                <p className="text-xs sm:text-sm font-medium text-rose-700 mt-0.5">
                  {event.id === 'rangotsav' ? event.subtitle : event.tagline}
                </p>
              )
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close registration modal"
            className="min-w-[44px] min-h-[44px] -mr-1.5 -mt-1 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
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
                  Verification Required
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
                  Back to Events
                </button>
              </div>
            </div>
          ) : confirmation ? (
            <div className="space-y-6 py-2">
              <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h3 className="font-display text-2xl font-bold text-slate-900">
                  Registration Confirmed
                </h3>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  {confirmation.participant.participant_name} is registered for{' '}
                  <span className="font-semibold text-slate-900">
                    {confirmation.event.name}
                  </span>
                  {confirmation.ageCategory
                    ? ` (${confirmation.ageCategory.category_name})`
                    : ''}
                  .
                </p>

                <div className="inline-block px-6 py-3 rounded-2xl bg-white border border-emerald-300 mt-2">
                  <span className="block text-[11px] font-medium text-slate-500">
                    Unique Registration ID
                  </span>
                  <span className="font-mono text-2xl font-bold tracking-tight text-slate-900">
                    {confirmation.registration.registration_code}
                  </span>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 text-sm bg-slate-50 rounded-2xl p-5 border border-slate-200">
                <div>
                  <span className="text-slate-500 block text-xs">Participant</span>
                  <span className="font-semibold text-slate-900">
                    {confirmation.participant.participant_name}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">Date of Birth</span>
                  <span className="font-semibold text-slate-900">
                    {formatReadableDate(confirmation.participant.dob)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">Parent / Guardian</span>
                  <span className="font-semibold text-slate-900">
                    {confirmation.participant.parent_name} · {confirmation.participant.mobile}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">Schedule</span>
                  <span className="font-semibold text-slate-900">
                    {formatReadableDate(confirmation.event.event_date)} ·{' '}
                    {formatTime12h(confirmation.event.start_time)}
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => {
                    try {
                      setError(null);
                      downloadRegistrationReceiptPdf({
                        registration: confirmation.registration,
                        participant: confirmation.participant,
                        event: confirmation.event,
                        ageCategory: confirmation.ageCategory,
                      });
                    } catch (pdfErr) {
                      setError(
                        pdfErr instanceof Error
                          ? `Registration succeeded (${confirmation.registration.registration_code}), but PDF download failed: ${pdfErr.message}`
                          : `Registration succeeded (${confirmation.registration.registration_code}), but PDF download failed. Please retry downloading.`
                      );
                    }
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-6 min-h-[44px] py-3 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download PDF Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 min-h-[44px] py-3 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Back to Events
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
              {(event.description ||
                (event.id === 'rangotsav' ? event.tagline : event.subtitle)) && (
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                  {event.description ||
                    (event.id === 'rangotsav' ? event.tagline : event.subtitle)}
                </p>
              )}

              {/* 2. Event Date, Time & Venue */}
              <div className="grid sm:grid-cols-2 gap-3 text-sm bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                  <div>
                    <span className="block text-xs text-slate-500">Event Date</span>
                    <span className="font-semibold text-slate-900">
                      {formatReadableDate(event.event_date)}
                    </span>
                  </div>
                </div>
                {event.reporting_time ? (
                  <>
                    <div className="flex items-start gap-2.5">
                      <Clock className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                      <div>
                        <span className="block text-xs text-slate-500">Reporting Time</span>
                        <span className="font-semibold text-slate-900">
                          {formatTime12h(event.reporting_time)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Clock className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                      <div>
                        <span className="block text-xs text-slate-500">Competition Start Time</span>
                        <span className="font-semibold text-slate-900">
                          {`${formatTime12h(event.start_time)}${event.id === 'rangotsav' ? ' onwards' : ''}`}
                        </span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                    <div>
                      <span className="block text-xs text-slate-500">Start Time</span>
                      <span className="font-semibold text-slate-900">
                        {`${formatTime12h(event.start_time)}${event.id === 'one_minute' || event.id === 'fancy_dress' || event.id === 'smart_baby' ? ' onwards' : ''}`}
                      </span>
                    </div>
                  </div>
                )}
                <div className={`flex items-start gap-2.5 ${event.reporting_time ? '' : 'sm:col-span-2'}`}>
                  <MapPin className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
                  <div>
                    <span className="block text-xs text-slate-500">Venue</span>
                    <span className="font-semibold text-slate-900">
                      {event.venue || 'Shri Devendra Dham'}
                    </span>
                  </div>
                </div>
              </div>

              {(event.id === 'rangotsav' || event.id === 'one_minute' || event.id === 'fancy_dress' || event.id === 'smart_baby' || (typeof event.capacity === 'number' && event.capacity > 0)) && (
                <div className="px-4 py-3 rounded-2xl bg-emerald-50/60 border border-emerald-200 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong className="text-emerald-900">Registration Fee: FREE</strong> · Limited seats (First Come, First Served) · No on-the-spot registration · Bring your <span className="font-mono font-semibold">{event.id_prefix}</span> code on competition day
                  </span>
                  {typeof event.capacity === 'number' && event.capacity > 0 && (
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {Math.max(0, event.capacity - event.registration_count)} of {event.capacity} seats remaining
                    </span>
                  )}
                </div>
              )}

              {/* 3. Age Categories & DOB Eligibility */}
              {event.age_categories.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    Age Categories & DOB Cutoffs
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {event.age_categories.map((cat) => (
                      <div
                        key={cat.id}
                        className={`p-3 rounded-xl border text-xs ${
                          eligibility.matchingCategory?.id === cat.id
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        <div className="font-semibold">{cat.category_name}</div>
                        <div className="text-slate-500 mt-0.5">
                          DOB: {formatReadableDate(cat.dob_start)} to{' '}
                          {formatReadableDate(cat.dob_end)}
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
                    Performance Categories
                  </h3>
                  <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {event.performance_categories.map((category) => (
                      <div
                        key={category}
                        className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-800"
                      >
                        {category}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Painting Themes & Suggested Topics (display only, no extra form fields) */}
              {event.painting_themes && event.painting_themes.length > 0 && (
                <div className="space-y-3">
                  <div>
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      Painting Themes & Suggested Topics
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Participants may choose ANY ONE topic from the following six broad themes.
                    </p>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {event.painting_themes.map((item, idx) => (
                      <div
                        key={item.theme}
                        className="p-3.5 rounded-2xl border border-slate-200 bg-white space-y-2"
                      >
                        <h4 className="font-display text-xs font-bold text-slate-900 uppercase tracking-wide">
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

              {/* 4. Event Rules & Guidelines (strictly from Supabase, never invented) */}
              <section
                aria-labelledby="event-rules-heading"
                className="p-4 sm:p-5 rounded-2xl bg-amber-50/45 border border-amber-200/80 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3
                    id="event-rules-heading"
                    className="font-display text-base font-bold text-slate-900"
                  >
                    Event Rules & Guidelines
                  </h3>
                  {event.rules && event.rules.length > 0 && (
                    <span className="text-xs font-medium text-slate-500 tabular-nums">
                      {event.rules.length} {event.rules.length === 1 ? 'rule' : 'rules'}
                    </span>
                  )}
                </div>

                {event.rules && event.rules.length > 0 ? (
                  <ol className="space-y-3">
                    {event.rules.map((rule, idx) => (
                      <li
                        key={`${event.id}-rule-${idx}`}
                        className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed"
                      >
                        <span
                          aria-hidden="true"
                          className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-white border border-amber-200 text-xs font-bold text-slate-800 shrink-0 mt-0.5 tabular-nums"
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
                  <p className="text-sm text-slate-600">
                    Event rules will be announced soon.
                  </p>
                )}
              </section>

              {(!event.registration_open || isCapacityFull) && (
                <div className="p-4 rounded-2xl bg-slate-100 border border-slate-200 flex items-center gap-3 text-sm text-slate-700">
                  <AlertCircle className="w-5 h-5 text-slate-600 shrink-0" />
                  <span>
                    {isCapacityFull
                      ? 'All seats for this event have been filled (First Come, First Served).'
                      : 'Registrations for this event are currently disabled by the organising committee.'}
                  </span>
                </div>
              )}

              {/* Registration Form */}
              <form onSubmit={handleSubmit} className="space-y-5 pt-2 border-t border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    Participant Registration Form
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

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="reg-child-name"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Child Full Name <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="reg-child-name"
                      type="text"
                      required
                      value={participantName}
                      onChange={(e) => setParticipantName(e.target.value)}
                      placeholder="Enter participant's full name"
                      className="w-full px-3.5 min-h-[44px] py-2.5 rounded-xl border border-slate-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400"
                    />
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor="reg-child-dob"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Child Date of Birth <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="reg-child-dob"
                      type="date"
                      required
                      max="2027-01-08"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="w-full min-w-0 appearance-none px-3.5 min-h-[44px] py-2.5 rounded-xl border border-slate-300 bg-white text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-parent-name"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Parent / Guardian Name <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="reg-parent-name"
                      type="text"
                      required
                      value={parentName}
                      onChange={(e) => setParentName(e.target.value)}
                      placeholder="Parent or guardian full name"
                      className="w-full px-3.5 min-h-[44px] py-2.5 rounded-xl border border-slate-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-parent-phone"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Parent Mobile Number <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="reg-parent-phone"
                      type="tel"
                      inputMode="numeric"
                      required
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="10-digit mobile number"
                      className="w-full px-3.5 min-h-[44px] py-2.5 rounded-xl border border-slate-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="reg-address"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Address / Locality
                    </label>
                    <input
                      id="reg-address"
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Area, Udaipur"
                      className="w-full px-3.5 min-h-[44px] py-2.5 rounded-xl border border-slate-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400"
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
                    className="w-full sm:w-auto px-5 min-h-[44px] py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !event.registration_open || isCapacityFull}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 min-h-[44px] py-2.5 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <span>Confirm Registration</span>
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
