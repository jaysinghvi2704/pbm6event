import { useState, type FormEvent } from 'react';
import {
  Download,
  ExternalLink,
  Loader2,
  Trash2,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  getLocalizedCategoryName,
  getLocalizedEventName,
  getLocalizedQuestionLabel,
} from '../i18n/eventContent';
import type {
  PortalEvent,
  RegistrationRecord,
  RegistrationStatus,
} from '../types/portal';
import {
  calculateAgeOnEventDate,
  formatEventDateWithWeekday,
  validateIndianMobile,
} from '../utils/eligibility';
import { downloadRegistrationReceiptPdf } from '../utils/pdfReceipt';
import { DobSelector } from './DobSelector';

interface AdminRegistrationModalProps {
  registration: RegistrationRecord | null;
  event: PortalEvent | null;
  accessToken: string;
  onClose: () => void;
  onUpdated: () => void;
}

export function AdminRegistrationModal({
  registration,
  event,
  accessToken,
  onClose,
  onUpdated,
}: AdminRegistrationModalProps) {
  const { lang, t, localizeError } = useLanguage();
  const part = registration?.participant;
  const [participantName, setParticipantName] = useState(
    part?.participant_name || ''
  );
  const [dob, setDob] = useState(part?.dob || '');
  const [parentName, setParentName] = useState(part?.parent_name || '');
  const [mobile, setMobile] = useState(part?.mobile || '');
  const [address, setAddress] = useState(part?.address || '');
  const [categoryCode, setCategoryCode] = useState(
    registration?.category_code || 'GENERAL'
  );
  const [status, setStatus] = useState<RegistrationStatus>(
    registration?.status || 'registered'
  );
  const [answers, setAnswers] = useState<Record<string, unknown>>(
    registration?.answers || {}
  );

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [loadingAttachment, setLoadingAttachment] = useState(false);
  const [attachmentUrl, setAttachmentUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!registration) return null;

  const ageCalc = dob ? calculateAgeOnEventDate(dob, undefined, lang) : null;

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!registration) return;
    setError(null);
    if (!dob) {
      setError(t.dobValidPrompt);
      return;
    }
    const mobileCheck = validateIndianMobile(mobile, lang);
    if (!mobileCheck.valid) {
      setError(mobileCheck.error || t.errInvalidMobile);
      return;
    }
    setSaving(true);

    try {
      const res = await fetch(`/api/admin/registrations/${registration.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          participant_name: participantName,
          dob,
          parent_name: parentName,
          mobile: mobileCheck.normalized,
          address,
          category_code: categoryCode,
          status,
          answers,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(localizeError(data.error) || t.errUnexpectedResponse);
        return;
      }
      onUpdated();
      onClose();
    } catch {
      setError(t.errNetworkRegister);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!registration) return;
    setError(null);
    setDeleting(true);

    try {
      const res = await fetch(`/api/admin/registrations/${registration.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(localizeError(data.error) || t.errUnexpectedResponse);
        return;
      }
      onUpdated();
      onClose();
    } catch {
      setError(t.errNetworkRegister);
    } finally {
      setDeleting(false);
    }
  }

  async function handleFetchAttachment() {
    if (!registration) return;
    setLoadingAttachment(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/registrations/${registration.id}/attachment`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(localizeError(data.error) || t.errUnexpectedResponse);
        return;
      }
      setAttachmentUrl(data.url);
    } catch {
      setError(t.errUnexpectedResponse);
    } finally {
      setLoadingAttachment(false);
    }
  }

  async function handleDownloadPdf() {
    if (!registration || !event || !part) return;
    setError(null);
    setDownloadingPdf(true);
    try {
      await downloadRegistrationReceiptPdf({
        registration,
        participant: part,
        event,
        ageCategory: matchingAgeCat,
        lang,
      });
    } catch (err) {
      setError(
        `${t.errPdfFailedPrefix} ${
          err instanceof Error ? err.message : t.errUnexpectedResponse
        }`
      );
    } finally {
      setDownloadingPdf(false);
    }
  }

  const matchingAgeCat =
    event?.age_categories.find((c) => c.category_code === categoryCode) || null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-reg-edit-title"
    >
      <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden my-0 sm:my-6 max-h-[92dvh] sm:max-h-[92vh] flex flex-col">
        <div className="px-4 py-4 sm:px-6 sm:py-5 border-b border-slate-200 flex items-center justify-between gap-3 sm:gap-4 shrink-0">
          <div className="min-w-0">
            <span className="font-mono text-xs font-semibold text-slate-500">
              {registration.registration_code}
            </span>
            <h2
              id="admin-reg-edit-title"
              className="font-display text-lg sm:text-xl font-bold text-slate-900 truncate"
            >
              {t.adminManageRegTitle}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {event && part && (
              <button
                type="button"
                disabled={downloadingPdf}
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-60"
              >
                {downloadingPdf ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>{t.adminPdfBtn}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.lookupCloseAria}
              className="min-w-[44px] min-h-[44px] -mr-1.5 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSave} className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-5">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 grid sm:grid-cols-2 gap-2">
            <span>
              {t.adminEventPrefixLabel}{' '}
              <strong className="text-slate-900">
                {event ? getLocalizedEventName(event, lang) : registration.event_id}
              </strong>
            </span>
            <span>
              {t.adminColEventDate}:{' '}
              <strong className="text-slate-900">
                {event?.event_date ? formatEventDateWithWeekday(event.event_date, lang) : '—'}
              </strong>
            </span>
            <span>
              {t.adminRegisteredLabel}{' '}
              <strong className="text-slate-900 tabular-nums">
                {new Date(registration.created_at).toLocaleString(
                  lang === 'hi' ? 'hi-IN' : 'en-IN',
                  { timeZone: 'Asia/Kolkata' }
                )}
              </strong>
            </span>
            <span>
              {t.calculatedAgeLabel}{' '}
              <strong className="text-slate-900">
                {ageCalc ? ageCalc.formatted : '—'}
              </strong>
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.regChildFullNameLabel}
              </label>
              <input
                type="text"
                required
                value={participantName}
                onChange={(e) => setParticipantName(e.target.value)}
                className="w-full px-3.5 min-h-[44px] sm:min-h-0 py-2 rounded-xl border border-slate-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div className="min-w-0 sm:col-span-2">
              <DobSelector
                idPrefix="admin-reg-dob"
                label={t.regDobLabel}
                required
                value={dob}
                onChange={setDob}
                showClearButton
                accent="slate"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.adminStatusLabel}
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as RegistrationStatus)}
                className="w-full px-3.5 min-h-[44px] sm:min-h-0 py-2 rounded-xl border border-slate-300 text-base sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="registered">{t.statusRegistered}</option>
                <option value="pending_review">{t.statusPendingReview}</option>
                <option value="checked_in">{t.statusCheckedIn}</option>
                <option value="cancelled">{t.statusCancelled}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.adminColAgeCategory}
              </label>
              {event && event.age_categories.length > 0 ? (
                <select
                  value={categoryCode}
                  onChange={(e) => setCategoryCode(e.target.value)}
                  className="w-full px-3.5 min-h-[44px] sm:min-h-0 py-2 rounded-xl border border-slate-300 text-base sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  {event.age_categories.map((c) => (
                    <option key={c.id} value={c.category_code}>
                      {getLocalizedCategoryName(c.category_name, lang)} ({c.category_code})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={categoryCode}
                  onChange={(e) => setCategoryCode(e.target.value)}
                  className="w-full px-3.5 min-h-[44px] sm:min-h-0 py-2 rounded-xl border border-slate-300 text-base sm:text-sm"
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.regParentNameLabel}
              </label>
              <input
                type="text"
                required
                value={parentName}
                onChange={(e) => setParentName(e.target.value)}
                className="w-full px-3.5 min-h-[44px] sm:min-h-0 py-2 rounded-xl border border-slate-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.adminParentMobileLabel}
              </label>
              <input
                type="tel"
                inputMode="numeric"
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                className="w-full px-3.5 min-h-[44px] sm:min-h-0 py-2 rounded-xl border border-slate-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.regAddressLabel}
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3.5 min-h-[44px] sm:min-h-0 py-2 rounded-xl border border-slate-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          {event?.questions && event.questions.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-slate-200">
              <h3 className="text-xs font-bold text-slate-900">
                {t.adminEventResponsesHeading}
              </h3>
              {event.questions.map((q) => (
                <div key={q.id}>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {getLocalizedQuestionLabel(q.label, lang)}
                  </label>
                  {q.field_type === 'checkbox' ? (
                    <input
                      type="checkbox"
                      checked={Boolean(answers[q.question_key])}
                      onChange={(e) =>
                        setAnswers((prev) => ({
                          ...prev,
                          [q.question_key]: e.target.checked,
                        }))
                      }
                      className="rounded border-slate-300"
                    />
                  ) : (
                    <input
                      type="text"
                      value={String(answers[q.question_key] ?? '')}
                      onChange={(e) =>
                        setAnswers((prev) => ({
                          ...prev,
                          [q.question_key]: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          {registration.pdf_path && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-700 font-medium">
                {t.adminUploadedDocLabel}
              </span>
              {attachmentUrl ? (
                <a
                  href={attachmentUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
                >
                  <span>{t.adminOpenSignedFile}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleFetchAttachment}
                  disabled={loadingAttachment}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                >
                  {loadingAttachment ? t.adminGeneratingLink : t.adminViewAttachment}
                </button>
              )}
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-slate-200">
            <div>
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3 min-h-[44px] sm:min-h-0 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{t.adminDeleteRegistration}</span>
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleDelete}
                    className="px-3 min-h-[40px] py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
                  >
                    {deleting ? t.adminDeletingBtn : t.adminConfirmDeleteBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-3 min-h-[40px] py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    {t.cancelBtn}
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 min-h-[44px] sm:min-h-0 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t.closeBtn}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] sm:min-h-0 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{saving ? t.adminSaving : t.adminSaveChanges}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
