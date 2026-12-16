import { useState, type FormEvent } from 'react';
import {
  Download,
  ExternalLink,
  Loader2,
  Trash2,
  X,
} from 'lucide-react';
import type {
  PortalEvent,
  RegistrationRecord,
  RegistrationStatus,
} from '../types/portal';
import { calculateAgeOnEventDate, formatReadableDate } from '../utils/eligibility';
import { downloadRegistrationReceiptPdf } from '../utils/pdfReceipt';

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
  const [loadingAttachment, setLoadingAttachment] = useState(false);
  const [attachmentUrl, setAttachmentUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!registration) return null;

  const ageCalc = dob ? calculateAgeOnEventDate(dob) : null;

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!registration) return;
    setError(null);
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
          mobile,
          address,
          category_code: categoryCode,
          status,
          answers,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to save changes.');
        return;
      }
      onUpdated();
      onClose();
    } catch {
      setError('Network error while saving registration.');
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
        setError(data.error || 'Failed to delete registration.');
        return;
      }
      onUpdated();
      onClose();
    } catch {
      setError('Network error while deleting registration.');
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
        setError(data.error || 'Could not load attachment link.');
        return;
      }
      setAttachmentUrl(data.url);
    } catch {
      setError('Failed to retrieve attachment URL.');
    } finally {
      setLoadingAttachment(false);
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
              Manage Registration
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {event && part && (
              <button
                type="button"
                onClick={() =>
                  downloadRegistrationReceiptPdf({
                    registration,
                    participant: part,
                    event,
                    ageCategory: matchingAgeCat,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>PDF</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="min-w-[44px] min-h-[44px] -mr-1.5 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSave} className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-5">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 grid sm:grid-cols-2 gap-2">
            <span>
              Event: <strong className="text-slate-900">{event?.name || registration.event_id}</strong>
            </span>
            <span>
              Event Date:{' '}
              <strong className="text-slate-900">
                {event?.event_date ? formatReadableDate(event.event_date) : '—'}
              </strong>
            </span>
            <span>
              Registered:{' '}
              <strong className="text-slate-900 tabular-nums">
                {new Date(registration.created_at).toLocaleString('en-IN', {
                  timeZone: 'Asia/Kolkata',
                })}
              </strong>
            </span>
            <span>
              Age on 9 Jan 2027:{' '}
              <strong className="text-slate-900">
                {ageCalc ? ageCalc.formatted : '—'}
              </strong>
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Participant Full Name
              </label>
              <input
                type="text"
                required
                value={participantName}
                onChange={(e) => setParticipantName(e.target.value)}
                className="w-full px-3.5 min-h-[44px] sm:min-h-0 py-2 rounded-xl border border-slate-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Date of Birth
              </label>
              <input
                type="date"
                required
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full min-w-0 appearance-none px-3.5 min-h-[44px] sm:min-h-0 py-2 rounded-xl border border-slate-300 bg-white text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as RegistrationStatus)}
                className="w-full px-3.5 min-h-[44px] sm:min-h-0 py-2 rounded-xl border border-slate-300 text-base sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="registered">Registered</option>
                <option value="pending_review">Pending Review</option>
                <option value="checked_in">Checked In</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Age Category
              </label>
              {event && event.age_categories.length > 0 ? (
                <select
                  value={categoryCode}
                  onChange={(e) => setCategoryCode(e.target.value)}
                  className="w-full px-3.5 min-h-[44px] sm:min-h-0 py-2 rounded-xl border border-slate-300 text-base sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  {event.age_categories.map((c) => (
                    <option key={c.id} value={c.category_code}>
                      {c.category_name} ({c.category_code})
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
                Parent / Guardian Name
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
                Parent Mobile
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
                Address / Locality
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
                Event-Specific Responses
              </h3>
              {event.questions.map((q) => (
                <div key={q.id}>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {q.label}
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
                Uploaded File / Document
              </span>
              {attachmentUrl ? (
                <a
                  href={attachmentUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
                >
                  <span>Open Signed File (2 min)</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleFetchAttachment}
                  disabled={loadingAttachment}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                >
                  {loadingAttachment ? 'Generating Link...' : 'View Attachment'}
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
                  <span>Delete Registration</span>
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleDelete}
                    title="Deletes this registration and removes the participant record only if no other registrations reference them"
                    className="px-3 min-h-[40px] py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
                  >
                    {deleting ? 'Deleting...' : 'Confirm Delete'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-3 min-h-[40px] py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Cancel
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
                Close
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] sm:min-h-0 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Save Changes</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
