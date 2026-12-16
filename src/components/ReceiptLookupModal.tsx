import { useState, type FormEvent } from 'react';
import { Download, FileSearch, Loader2, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedEventName } from '../i18n/eventContent';
import type { RegistrationConfirmation } from '../types/portal';
import { formatReadableDate } from '../utils/eligibility';
import { downloadRegistrationReceiptPdf } from '../utils/pdfReceipt';

interface ReceiptLookupModalProps {
  open: boolean;
  onClose: () => void;
}

export function ReceiptLookupModal({ open, onClose }: ReceiptLookupModalProps) {
  const { lang, t, localizeError } = useLanguage();
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [pdfDownloading, setPdfDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RegistrationConfirmation | null>(null);

  if (!open) return null;

  function getStatusLabel(status: string): string {
    switch (status) {
      case 'confirmed':
        return t.statusConfirmed;
      case 'checked_in':
        return t.statusCheckedIn;
      case 'cancelled':
        return t.statusCancelled;
      case 'pending_review':
        return t.statusPendingReview;
      default:
        return t.statusRegistered;
    }
  }

  async function handleLookup(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);

    try {
      const params = new URLSearchParams({
        code: code.trim().toUpperCase(),
        phone: phone.trim(),
      });
      const res = await fetch(`/api/registrations/lookup?${params.toString()}`);
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setError(`${t.lookupUnexpectedError} (HTTP ${res.status})`);
        return;
      }
      const data = await res.json();

      if (!res.ok) {
        setError(localizeError(data.error) || t.lookupNotFoundError);
        return;
      }

      setResult(data as RegistrationConfirmation);
    } catch {
      setError(t.lookupNetworkError);
    } finally {
      setLoading(false);
    }
  }

  async function handleDownload() {
    if (!result) return;
    try {
      setError(null);
      setPdfDownloading(true);
      await downloadRegistrationReceiptPdf({
        registration: result.registration,
        participant: result.participant,
        event: result.event,
        ageCategory: result.ageCategory,
        lang,
      });
    } catch (pdfErr) {
      const msg = pdfErr instanceof Error ? pdfErr.message : '';
      setError(`${t.errPdfFailedPrefix} ${msg}`.trim());
    } finally {
      setPdfDownloading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-lookup-title"
    >
      <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-lg w-full border border-slate-200 shadow-xl overflow-hidden max-h-[92dvh] sm:max-h-[92vh] flex flex-col">
        <div className="px-4 py-4 sm:px-6 sm:py-5 border-b border-slate-100 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileSearch className="w-5 h-5 text-rose-600 shrink-0" aria-hidden="true" />
            <h2
              id="receipt-lookup-title"
              className="font-display text-lg sm:text-xl font-bold text-slate-900 truncate"
            >
              {t.lookupTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.lookupCloseAria}
            className="min-w-[44px] min-h-[44px] -mr-1.5 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto overscroll-contain">
          <p className="text-sm text-slate-600 leading-relaxed">
            {t.lookupDescription}
          </p>

          <form onSubmit={handleLookup} className="space-y-4">
            <div>
              <label
                htmlFor="lookup-code"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                {t.lookupRegIdLabel}
              </label>
              <input
                id="lookup-code"
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder={t.lookupRegIdPlaceholder}
                className="w-full px-3.5 min-h-[44px] py-2.5 rounded-xl border border-slate-300 font-mono text-base sm:text-sm uppercase focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400"
              />
            </div>

            <div>
              <label
                htmlFor="lookup-phone"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                {t.lookupPhoneLabel}
              </label>
              <input
                id="lookup-phone"
                type="tel"
                inputMode="numeric"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={t.lookupPhonePlaceholder}
                className="w-full px-3.5 min-h-[44px] py-2.5 rounded-xl border border-slate-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-5 min-h-[44px] py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t.lookupSearching}</span>
                </>
              ) : (
                <span>{t.lookupSubmit}</span>
              )}
            </button>
          </form>

          {result && (
            <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-sm font-bold text-slate-900">
                    {result.registration.registration_code}
                  </p>
                  <p className="text-base font-semibold text-slate-900 mt-0.5">
                    {result.participant.participant_name}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    {result.event ? getLocalizedEventName(result.event, lang) : ''} ·{' '}
                    {formatReadableDate(result.event?.event_date || '', lang)}
                  </p>
                </div>
                <span className="text-xs font-semibold text-emerald-700 shrink-0">
                  {getStatusLabel(result.registration.status)}
                </span>
              </div>

              <button
                type="button"
                disabled={pdfDownloading}
                onClick={handleDownload}
                className="w-full inline-flex items-center justify-center gap-2 px-4 min-h-[44px] py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {pdfDownloading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>{pdfDownloading ? t.preparingPdf : t.downloadPdfReceipt}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
