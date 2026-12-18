import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  BarChart3,
  CalendarDays,
  Check,
  Clock,
  Copy,
  Database,
  Download,
  FileSpreadsheet,
  KeyRound,
  Loader2,
  LogOut,
  RefreshCw,
  Search,
  Settings2,
  Trash2,
  Users,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  getLocalizedCategoryName,
  getLocalizedEventName,
} from '../i18n/eventContent';
import type { TranslationDictionary } from '../i18n/translations';
import type {
  AdminStatistics,
  HistoricalDuplicateGroup,
  PortalBootstrapResponse,
  PortalEvent,
  RegistrationRecord,
} from '../types/portal';
import { formatEventDateWithWeekday, formatReadableDate } from '../utils/eligibility';
import { downloadRegistrationReceiptPdf } from '../utils/pdfReceipt';
import { NON_DESTRUCTIVE_SCHEMA_SQL } from '../utils/schemaSql';
import { AdminEventsManager } from './AdminEventsManager';
import { AdminRegistrationModal } from './AdminRegistrationModal';

type AdminTab = 'overview' | 'registrations' | 'events' | 'database';

interface AdminOverviewData {
  tablesReady: boolean;
  missingTables: string[];
  rulesTableReady?: boolean;
  events: PortalEvent[];
  registrations: RegistrationRecord[];
  statistics: AdminStatistics | null;
  historicalDuplicates?: HistoricalDuplicateGroup[];
  hasAdminEmailRestriction?: boolean;
  adminEmail?: string;
}

interface AdminDashboardProps {
  supabaseConfigured: boolean;
  portalData?: PortalBootstrapResponse | null;
  onPortalDataChanged: () => void;
}

function getIstDateString(isoTimestamp: string): string {
  const dt = new Date(isoTimestamp);
  if (Number.isNaN(dt.getTime())) return '';
  return new Date(dt.getTime() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function isPendingReviewReg(reg: RegistrationRecord): boolean {
  if (reg.status === 'pending_review') return true;
  return (reg.answers as Record<string, unknown> | undefined)?._review_status === 'pending_review';
}

function getLocalizedRegStatusLabel(
  reg: RegistrationRecord,
  t: TranslationDictionary
): string {
  if (isPendingReviewReg(reg)) return t.statusPendingReview;
  switch (reg.status) {
    case 'registered':
      return t.statusRegistered;
    case 'confirmed':
      return t.statusConfirmed;
    case 'checked_in':
      return t.statusCheckedIn;
    case 'cancelled':
      return t.statusCancelled;
    default:
      return String(reg.status || '').replace('_', ' ');
  }
}

export function AdminDashboard({
  supabaseConfigured,
  portalData,
  onPortalDataChanged,
}: AdminDashboardProps) {
  const { lang, t, localizeError } = useLanguage();
  // Token strictly held in React memory (never persisted to localStorage/sessionStorage)
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string>('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterEventId, setFilterEventId] = useState('all');
  const [filterCategoryCode, setFilterCategoryCode] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterEventDate, setFilterEventDate] = useState('');
  const [filterRegDate, setFilterRegDate] = useState('');
  const [selectedRegistration, setSelectedRegistration] =
    useState<RegistrationRecord | null>(null);

  const [copiedSql, setCopiedSql] = useState(false);
  const [exportingEventId, setExportingEventId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmBulkMode, setConfirmBulkMode] = useState<'selected' | 'demo' | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkNotice, setBulkNotice] = useState<string | null>(null);
  const [confirmRowDeleteId, setConfirmRowDeleteId] = useState<string | null>(null);
  const [deletingRowId, setDeletingRowId] = useState<string | null>(null);

  const fetchOverview = useCallback(async (token: string) => {
    setLoadingOverview(true);
    setOverviewError(null);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setOverviewError(`${t.adminInvalidServerResp} (HTTP ${res.status})`);
        return;
      }
      const data = await res.json();
      if (res.status === 401) {
        setAccessToken(null);
        setOverview(null);
        return;
      }
      if (!res.ok) {
        setOverviewError(localizeError(data.error) || t.adminLoginFailed);
        return;
      }
      setOverview(data as AdminOverviewData);
    } catch {
      setOverviewError(t.adminReachServerFailed);
    } finally {
      setLoadingOverview(false);
    }
  }, [localizeError, t.adminInvalidServerResp, t.adminLoginFailed, t.adminReachServerFailed]);

  useEffect(() => {
    if (accessToken) {
      fetchOverview(accessToken);
    }
  }, [accessToken, fetchOverview]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setLoginLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setLoginError(`${t.adminInvalidServerResp} (HTTP ${res.status})`);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setLoginError(localizeError(data.error) || t.adminLoginFailed);
        return;
      }
      setAccessToken(data.accessToken);
      setAdminEmail(data.user?.email || loginEmail.trim());
      setLoginPassword('');
    } catch {
      setLoginError(t.adminReachServerFailed);
    } finally {
      setLoginLoading(false);
    }
  }

  function handleLogout() {
    setAccessToken(null);
    setOverview(null);
    setAdminEmail('');
  }

  async function handleDownloadRowPdf(reg: RegistrationRecord, ev: PortalEvent) {
    if (!reg.participant) return;
    setOverviewError(null);
    try {
      const matchingCat =
        ev.age_categories.find((c) => c.category_code === reg.category_code) || null;
      await downloadRegistrationReceiptPdf({
        registration: reg,
        participant: reg.participant,
        event: ev,
        ageCategory: matchingCat,
        lang,
      });
    } catch (err) {
      setOverviewError(
        `${t.errPdfFailedPrefix} ${
          err instanceof Error ? err.message : t.errUnexpectedResponse
        }`
      );
    }
  }

  async function handleExportAllEventsExcel(applyActiveFilters = false) {
    if (!accessToken) return;
    setExportingEventId('__all__');
    setOverviewError(null);
    try {
      const params = new URLSearchParams();
      params.set('lang', lang);
      if (applyActiveFilters) {
        if (filterCategoryCode !== 'all') params.set('categoryCode', filterCategoryCode);
        if (filterStatus !== 'all') params.set('status', filterStatus);
        if (filterEventDate) params.set('eventDate', filterEventDate);
        if (filterRegDate) params.set('regDate', filterRegDate);
        if (searchTerm.trim()) params.set('search', searchTerm.trim());
      }
      const query = params.toString();
      const url = `/api/admin/events/export-all${query ? `?${query}` : ''}`;

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setOverviewError(localizeError(errData.error) || t.errUnexpectedResponse);
        return;
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download =
        lang === 'hi'
          ? 'Pushp-Baal-Mela-6_All-Events_Hindi.xlsx'
          : 'Pushp-Baal-Mela-6_All-Events.xlsx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch {
      setOverviewError(t.errNetworkRegister);
    } finally {
      setExportingEventId(null);
    }
  }

  async function handleExportExcel(event: PortalEvent, applyActiveFilters = false) {
    if (!accessToken) return;
    setExportingEventId(event.id);
    setOverviewError(null);
    try {
      const params = new URLSearchParams();
      params.set('lang', lang);
      if (applyActiveFilters) {
        if (filterCategoryCode !== 'all') params.set('categoryCode', filterCategoryCode);
        if (filterStatus !== 'all') params.set('status', filterStatus);
        if (filterEventDate) params.set('eventDate', filterEventDate);
        if (filterRegDate) params.set('regDate', filterRegDate);
        if (searchTerm.trim()) params.set('search', searchTerm.trim());
      }
      const query = params.toString();
      const url = `/api/admin/events/${event.id}/export${query ? `?${query}` : ''}`;

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setOverviewError(localizeError(errData.error) || t.errUnexpectedResponse);
        return;
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      const safeTitle = event.name.replace(/[^a-zA-Z0-9]+/g, '-');
      a.download = `Pushp-Baal-Mela-6_${event.id_prefix}_${safeTitle}${lang === 'hi' ? '_Hindi' : ''}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch {
      setOverviewError(t.errNetworkRegister);
    } finally {
      setExportingEventId(null);
    }
  }

  async function handleDeleteSingleRow(reg: RegistrationRecord) {
    if (!accessToken) return;
    setDeletingRowId(reg.id);
    setOverviewError(null);
    setBulkNotice(null);
    try {
      const res = await fetch(`/api/admin/registrations/${reg.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setOverviewError(localizeError(data.error) || t.adminDeleteFailed);
        return;
      }
      setConfirmRowDeleteId(null);
      setSelectedIds((prev) => prev.filter((id) => id !== reg.id));
      setBulkNotice(
        `${t.adminDeletedPrefix} ${reg.registration_code}${
          data.participantDeleted ? t.adminParticipantCleanupSuffix : '.'
        }`
      );
      await fetchOverview(accessToken);
      onPortalDataChanged();
    } catch {
      setOverviewError(t.adminNetworkActionError);
    } finally {
      setDeletingRowId(null);
    }
  }

  async function handleReviewAction(reg: RegistrationRecord, action: 'approve' | 'reject') {
    if (!accessToken) return;
    setDeletingRowId(reg.id);
    setOverviewError(null);
    setBulkNotice(null);
    try {
      const res = await fetch(`/api/admin/registrations/${reg.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ reviewAction: action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOverviewError(localizeError(data.error) || t.adminReviewUpdateFailed);
        return;
      }
      setBulkNotice(
        action === 'approve'
          ? `${t.adminApprovedPrefix} ${reg.registration_code}.`
          : `${t.adminRejectedPrefix} ${reg.registration_code}.`
      );
      await fetchOverview(accessToken);
      onPortalDataChanged();
    } catch {
      setOverviewError(t.adminNetworkActionError);
    } finally {
      setDeletingRowId(null);
    }
  }

  function handleCopySql() {
    navigator.clipboard.writeText(NON_DESTRUCTIVE_SCHEMA_SQL);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  }

  async function handleBulkCleanup(mode: 'selected' | 'demo') {
    if (!accessToken) return;
    setBulkBusy(true);
    setOverviewError(null);
    setBulkNotice(null);
    try {
      const res = await fetch('/api/admin/registrations/bulk-cleanup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(
          mode === 'demo' ? { mode: 'demo' } : { mode: 'selected', ids: selectedIds }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setOverviewError(localizeError(data.error) || t.adminBulkCleanupFailed);
        return;
      }
      setSelectedIds([]);
      setConfirmBulkMode(null);
      setBulkNotice(
        `${t.adminBulkCleanedBefore} ${data.deletedCount ?? 0} ${t.adminBulkCleanedMiddle} ${
          data.deletedParticipantsCount ?? 0
        } ${t.adminBulkCleanedAfter}`
      );
      await fetchOverview(accessToken);
      onPortalDataChanged();
    } catch {
      setOverviewError(t.adminNetworkActionError);
    } finally {
      setBulkBusy(false);
    }
  }

  const eventMap = useMemo(() => {
    const map = new Map<string, PortalEvent>();
    for (const e of overview?.events || []) {
      map.set(e.id, e);
    }
    return map;
  }, [overview]);

  const availableCategoryCodes = useMemo(() => {
    const set = new Set<string>();
    for (const ev of overview?.events || []) {
      if (filterEventId !== 'all' && ev.id !== filterEventId) continue;
      for (const c of ev.age_categories) {
        set.add(c.category_code);
      }
    }
    return Array.from(set);
  }, [overview, filterEventId]);

  const availableEventDates = useMemo(() => {
    const set = new Set<string>();
    for (const ev of overview?.events || []) {
      if (ev.event_date) set.add(ev.event_date);
    }
    return Array.from(set).sort();
  }, [overview]);

  const hasActiveFilters = Boolean(
    searchTerm.trim() ||
      filterEventId !== 'all' ||
      filterCategoryCode !== 'all' ||
      filterStatus !== 'all' ||
      filterEventDate ||
      filterRegDate
  );

  const filteredRegistrations = useMemo(() => {
    const list = overview?.registrations || [];
    const q = searchTerm.trim().toLowerCase();

    return list.filter((reg) => {
      const ev = eventMap.get(reg.event_id);
      if (filterEventId !== 'all' && reg.event_id !== filterEventId) {
        return false;
      }
      if (filterCategoryCode !== 'all' && reg.category_code !== filterCategoryCode) {
        return false;
      }
      if (filterStatus === 'pending_review') {
        if (!isPendingReviewReg(reg)) return false;
      } else if (filterStatus !== 'all' && reg.status !== filterStatus) {
        return false;
      }
      if (filterEventDate && ev?.event_date !== filterEventDate) {
        return false;
      }
      if (filterRegDate && getIstDateString(reg.created_at) !== filterRegDate) {
        return false;
      }
      if (q) {
        const part = reg.participant;
        const matches =
          reg.registration_code.toLowerCase().includes(q) ||
          (part?.participant_name || '').toLowerCase().includes(q) ||
          (part?.parent_name || '').toLowerCase().includes(q) ||
          (part?.mobile || '').toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [
    overview,
    eventMap,
    searchTerm,
    filterEventId,
    filterCategoryCode,
    filterStatus,
    filterEventDate,
    filterRegDate,
  ]);

  if (!accessToken) {
    const apiUnreachable = portalData?.apiReachable === false;
    const isConfigured = apiUnreachable ? true : Boolean(portalData?.configured ?? supabaseConfigured);

    return (
      <div className="min-h-[calc(100vh-4.25rem)] bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
              {t.adminLoginTitle}
            </h1>
            <p className="text-sm text-slate-600">
              {t.adminLoginSubtitle}
            </p>
          </div>

          {apiUnreachable ? (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-2">
              <p className="font-semibold">{t.adminApiUnreachableTitle}</p>
              <p>
                {localizeError(portalData?.setupError) || t.apiFailedDefaultMsg}
              </p>
              <button
                type="button"
                onClick={onPortalDataChanged}
                className="px-3 py-1.5 rounded-lg bg-rose-700 text-white font-semibold cursor-pointer"
              >
                {t.retryConnection}
              </button>
            </div>
          ) : !isConfigured ? (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
              <p className="font-semibold">{t.adminEnvNotConfiguredTitle}</p>
              <p>
                {localizeError(portalData?.setupError) || t.dbCredsInstructions}
              </p>
            </div>
          ) : null}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                {t.adminEmailLabel}
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder={t.adminEmailPlaceholder}
                className="w-full px-3.5 min-h-[44px] py-2.5 rounded-xl border border-slate-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                {t.adminPasswordLabel}
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder={t.adminPasswordPlaceholder}
                className="w-full px-3.5 min-h-[44px] py-2.5 rounded-xl border border-slate-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            {loginError && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700"
              >
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loginLoading || !isConfigured}
              className="w-full inline-flex items-center justify-center gap-2 px-5 min-h-[44px] py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loginLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t.adminSigningInBtn}</span>
                </>
              ) : (
                <span>{t.adminSignInBtn}</span>
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4.25rem)] bg-slate-50 flex flex-col lg:flex-row overflow-x-clip">
      <aside className="lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 shrink-0 flex flex-col justify-between">
        <div className="p-3 sm:p-4 space-y-2 lg:space-y-1">
          <div className="px-2 sm:px-3 py-1.5 lg:py-2 lg:mb-2 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="block text-[11px] sm:text-xs font-semibold text-slate-400">
                {t.adminSignedInAs}
              </span>
              <span className="block text-xs font-semibold text-slate-900 truncate">
                {adminEmail}
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>{t.adminSignOut}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-1.5 lg:gap-1">
            {[
              { id: 'overview', label: t.adminTabOverview, icon: BarChart3 },
              { id: 'registrations', label: t.adminTabRegistrations, icon: Users },
              { id: 'events', label: t.adminTabEvents, icon: Settings2 },
              { id: 'database', label: t.adminTabDatabase, icon: Database },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id as AdminTab)}
                  className={`w-full flex items-center justify-center lg:justify-start gap-2 px-3 min-h-[42px] py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 bg-slate-50 lg:bg-transparent hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="hidden lg:block p-4 border-t border-slate-200">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>{t.adminSignOut}</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-5 sm:space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500">
              <span>{t.adminBreadcrumbRoot}</span>
              <span aria-hidden="true"> / </span>
              <span className="text-slate-900 font-semibold">
                {activeTab === 'overview' && t.adminTabOverview}
                {activeTab === 'registrations' && t.adminTabRegistrations}
                {activeTab === 'events' && t.adminTabEvents}
                {activeTab === 'database' && t.adminTabDatabase}
              </span>
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-900 mt-0.5">
              {activeTab === 'overview' && t.adminTitleOverview}
              {activeTab === 'registrations' && t.adminTitleRegistrations}
              {activeTab === 'events' && t.adminTitleEvents}
              {activeTab === 'database' && t.adminTitleDatabase}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => {
              if (accessToken) fetchOverview(accessToken);
              onPortalDataChanged();
            }}
            disabled={loadingOverview}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loadingOverview ? 'animate-spin' : ''}`}
            />
            <span>{t.adminRefreshData}</span>
          </button>
        </div>

        {overviewError && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
            {overviewError}
          </div>
        )}

        {/* TAB 1: Overview & Statistics */}
        {activeTab === 'overview' && overview?.statistics && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200">
                <span className="text-xs text-slate-500">{t.adminTotalRegistrations}</span>
                <p className="font-display text-3xl font-bold text-slate-900 mt-1 tabular-nums">
                  {overview.statistics.totalRegistrations}
                </p>
                <span className="text-xs text-slate-500 mt-1 block tabular-nums">
                  {overview.statistics.confirmedRegistrations} {t.adminActiveWord} ·{' '}
                  {overview.statistics.checkedInRegistrations} {t.adminCheckedInWord} ·{' '}
                  {overview.statistics.cancelledRegistrations} {t.adminCancelledWord}
                </span>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200">
                <span className="text-xs text-slate-500">{t.adminRegistrationsToday}</span>
                <p className="font-display text-3xl font-bold text-slate-900 mt-1 tabular-nums">
                  {overview.statistics.registrationsToday}
                </p>
                <span className="text-xs text-slate-500 mt-1 block">
                  {t.adminSubmittedToday}
                </span>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200">
                <span className="text-xs text-slate-500">{t.adminEventsStatus}</span>
                <p className="font-display text-3xl font-bold text-slate-900 mt-1 tabular-nums">
                  {overview.statistics.openEvents} / {overview.statistics.totalEvents}
                </p>
                <span className="text-xs text-slate-500 mt-1 block tabular-nums">
                  {overview.statistics.openEvents} {t.adminOpenWord} ·{' '}
                  {overview.statistics.closedEvents} {t.adminClosedWord}
                </span>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200">
                <span className="text-xs text-slate-500">{t.adminDayWiseCount}</span>
                <div className="mt-2 space-y-1 text-xs">
                  {(overview.statistics.dayWiseCounts?.length
                    ? overview.statistics.dayWiseCounts
                    : [
                        {
                          eventDate: '2027-01-09',
                          label: '9 Jan 2027',
                          count: overview.statistics.day1Count,
                        },
                        {
                          eventDate: '2027-01-10',
                          label: '10 Jan 2027',
                          count: overview.statistics.day2Count,
                        },
                      ]
                  ).map((day) => (
                    <div
                      key={day.eventDate}
                      className="flex items-center justify-between text-slate-700"
                    >
                      <span>{formatEventDateWithWeekday(day.eventDate, lang)}</span>
                      <span className="font-mono font-bold text-slate-900 tabular-nums">
                        {day.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
              <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-slate-400 shrink-0" />
                  <h2 className="font-display text-sm sm:text-base font-bold text-slate-900">
                    {t.adminPerEventTitle}
                  </h2>
                </div>
                <button
                  type="button"
                  disabled={exportingEventId === '__all__'}
                  onClick={() => handleExportAllEventsExcel(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  {exportingEventId === '__all__' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                  )}
                  <span>{t.adminDownloadAllEvents}</span>
                </button>
              </div>

              <div className="md:hidden divide-y divide-slate-200">
                {overview.statistics.byEvent.map((evStat) => {
                  const evObj = eventMap.get(evStat.eventId);
                  return (
                    <div key={evStat.eventId} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-mono font-semibold text-slate-700">
                              {evStat.idPrefix}
                            </span>
                            <span className="text-slate-400">·</span>
                            <span className={evStat.isOpen ? 'font-semibold text-emerald-700' : 'font-semibold text-slate-500'}>
                              {evStat.isOpen ? t.adminStatusOpen : t.adminStatusDisabled}
                            </span>
                            <span className="text-slate-400">·</span>
                            <span className="text-slate-600">
                              {formatEventDateWithWeekday(evStat.eventDate, lang)}
                            </span>
                          </div>
                          <div className="font-medium text-slate-900 text-sm mt-0.5">
                            {evObj ? getLocalizedEventName(evObj, lang) : evStat.eventName}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                            {evStat.categories
                              .map(
                                (c) =>
                                  `${getLocalizedCategoryName(c.categoryName, lang)}: ${c.count}`
                              )
                              .join(' · ')}
                          </div>
                        </div>
                        <span className="font-mono text-base font-bold text-slate-900 tabular-nums shrink-0">
                          {evStat.count}
                        </span>
                      </div>
                      {evObj && (
                        <button
                          type="button"
                          disabled={exportingEventId === evObj.id}
                          onClick={() => handleExportExcel(evObj, false)}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 min-h-[38px] rounded-lg border border-slate-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                        >
                          {exportingEventId === evObj.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                          )}
                          <span>{t.adminDownloadXlsx}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <tr>
                      <th className="px-4 py-3">{t.adminColPrefix}</th>
                      <th className="px-4 py-3">{t.adminColEventCategories}</th>
                      <th className="px-4 py-3">{t.adminColEventDate}</th>
                      <th className="px-4 py-3">{t.adminColStatus}</th>
                      <th className="px-4 py-3 text-right">{t.adminColActiveCount}</th>
                      <th className="px-4 py-3 text-right">{t.adminColExcelExport}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {overview.statistics.byEvent.map((evStat) => {
                      const evObj = eventMap.get(evStat.eventId);
                      return (
                        <tr key={evStat.eventId} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700">
                            {evStat.idPrefix}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-900">
                              {evObj ? getLocalizedEventName(evObj, lang) : evStat.eventName}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                              {evStat.categories
                                .map(
                                  (c) =>
                                    `${getLocalizedCategoryName(c.categoryName, lang)}: ${c.count}`
                                )
                                .join(' · ')}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                            {formatEventDateWithWeekday(evStat.eventDate, lang)}
                          </td>
                          <td className="px-4 py-3 text-xs font-semibold">
                            <span
                              className={
                                evStat.isOpen ? 'text-emerald-700' : 'text-slate-500'
                              }
                            >
                              {evStat.isOpen ? t.adminStatusOpen : t.adminStatusDisabled}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs font-bold text-slate-900 tabular-nums">
                            {evStat.count}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {evObj && (
                              <button
                                type="button"
                                disabled={exportingEventId === evObj.id}
                                onClick={() => handleExportExcel(evObj, false)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 whitespace-nowrap cursor-pointer"
                              >
                                {exportingEventId === evObj.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <FileSpreadsheet className="w-3.5 h-3.5" />
                                )}
                                <span>{t.adminDownloadXlsx}</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Latest Registrations */}
            <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
              <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-400" />
                  <h2 className="font-display text-sm sm:text-base font-bold text-slate-900">
                    {t.adminLatestRegistrations}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('registrations')}
                  className="text-xs font-semibold text-slate-700 hover:text-slate-900 underline cursor-pointer"
                >
                  {t.adminViewAllRegistrations}
                </button>
              </div>

              {overview.statistics.latestRegistrations.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  {t.adminNoRegistrationsYet}
                </div>
              ) : (
                <>
                  <div className="md:hidden divide-y divide-slate-200">
                    {overview.statistics.latestRegistrations.map((item) => {
                      const evObj = eventMap.get(item.eventId);
                      return (
                        <div key={item.id} className="p-4 space-y-1 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-bold text-slate-900">
                              {item.registrationCode}
                            </span>
                            <span className="text-slate-500 tabular-nums">
                              {new Date(item.createdAt).toLocaleString(
                                lang === 'hi' ? 'hi-IN' : 'en-IN',
                                { timeZone: 'Asia/Kolkata' }
                              )}
                            </span>
                          </div>
                          <div className="text-sm font-semibold text-slate-900">
                            {item.participantName}
                          </div>
                          <div className="text-slate-600 tabular-nums">
                            {item.parentName} · {item.mobile}
                          </div>
                          <div className="text-slate-700">
                            {evObj ? getLocalizedEventName(evObj, lang) : item.eventName} (
                            {getLocalizedCategoryName(item.categoryName, lang)})
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                        <tr>
                          <th className="px-4 py-3">{t.adminColRegId}</th>
                          <th className="px-4 py-3">{t.adminColChildName}</th>
                          <th className="px-4 py-3">
                            {t.adminColParentGuardian} · {t.adminColMobile}
                          </th>
                          <th className="px-4 py-3">
                            {t.adminColEvent} · {t.adminColCategory}
                          </th>
                          <th className="px-4 py-3">{t.adminColRegisteredIst}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {overview.statistics.latestRegistrations.map((item) => {
                          const evObj = eventMap.get(item.eventId);
                          return (
                            <tr key={item.id} className="hover:bg-slate-50/70">
                              <td className="px-4 py-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                                {item.registrationCode}
                              </td>
                              <td className="px-4 py-3 font-medium text-slate-900">
                                {item.participantName}
                              </td>
                              <td className="px-4 py-3 text-slate-600 tabular-nums">
                                {item.parentName} · {item.mobile}
                              </td>
                              <td className="px-4 py-3 text-slate-700">
                                {evObj ? getLocalizedEventName(evObj, lang) : item.eventName} (
                                {getLocalizedCategoryName(item.categoryName, lang)})
                              </td>
                              <td className="px-4 py-3 text-slate-600 tabular-nums whitespace-nowrap">
                                {new Date(item.createdAt).toLocaleString(
                                  lang === 'hi' ? 'hi-IN' : 'en-IN',
                                  { timeZone: 'Asia/Kolkata' }
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: Registrations Table */}
        {activeTab === 'registrations' && overview && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                <div className="relative lg:col-span-2 min-w-0">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={t.adminSearchPlaceholder}
                    className="w-full pl-9 pr-3 min-h-[42px] sm:min-h-0 py-2 rounded-xl border border-slate-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>

                <select
                  value={filterEventId}
                  onChange={(e) => {
                    setFilterEventId(e.target.value);
                    setFilterCategoryCode('all');
                  }}
                  aria-label={t.adminAllEvents}
                  className="w-full min-w-0 px-3 min-h-[42px] sm:min-h-0 py-2 rounded-xl border border-slate-300 text-base sm:text-sm bg-white"
                >
                  <option value="all">{t.adminAllEvents}</option>
                  {overview.events.map((e) => (
                    <option key={e.id} value={e.id}>
                      {getLocalizedEventName(e, lang)}
                    </option>
                  ))}
                </select>

                <select
                  value={filterCategoryCode}
                  onChange={(e) => setFilterCategoryCode(e.target.value)}
                  aria-label={t.adminAllCategories}
                  className="w-full min-w-0 px-3 min-h-[42px] sm:min-h-0 py-2 rounded-xl border border-slate-300 text-base sm:text-sm bg-white"
                >
                  <option value="all">{t.adminAllCategories}</option>
                  {availableCategoryCodes.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>

                <select
                  value={filterEventDate}
                  onChange={(e) => setFilterEventDate(e.target.value)}
                  aria-label={t.adminAllEventDates}
                  className="w-full min-w-0 px-3 min-h-[42px] sm:min-h-0 py-2 rounded-xl border border-slate-300 text-base sm:text-sm bg-white"
                >
                  <option value="">{t.adminAllEventDates}</option>
                  {availableEventDates.map((d) => (
                    <option key={d} value={d}>
                      {formatEventDateWithWeekday(d, lang)}
                    </option>
                  ))}
                </select>

                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  aria-label={t.adminAllStatuses}
                  className="w-full min-w-0 px-3 min-h-[42px] sm:min-h-0 py-2 rounded-xl border border-slate-300 text-base sm:text-sm bg-white"
                >
                  <option value="all">{t.adminAllStatuses}</option>
                  <option value="registered">{t.statusRegistered}</option>
                  <option value="pending_review">{t.statusPendingReview}</option>
                  <option value="checked_in">{t.statusCheckedIn}</option>
                  <option value="cancelled">{t.statusCancelled}</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <label htmlFor="filter-reg-date" className="font-semibold text-slate-600">
                    {t.adminFilterRegDate}
                  </label>
                  <input
                    id="filter-reg-date"
                    type="date"
                    value={filterRegDate}
                    onChange={(e) => setFilterRegDate(e.target.value)}
                    className="min-w-0 appearance-none px-2.5 min-h-[38px] sm:min-h-0 py-1.5 rounded-lg border border-slate-300 text-sm sm:text-xs bg-white"
                  />
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchTerm('');
                        setFilterEventId('all');
                        setFilterCategoryCode('all');
                        setFilterStatus('all');
                        setFilterEventDate('');
                        setFilterRegDate('');
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      {t.adminClearFilters}
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(filterEventId !== 'all'
                    ? overview.events.filter((ev) => ev.id === filterEventId)
                    : overview.events
                  ).map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      disabled={exportingEventId === ev.id}
                      onClick={() =>                      handleExportExcel(ev, true)}
                      title={ev.name}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 whitespace-nowrap cursor-pointer"
                    >
                      {exportingEventId === ev.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {ev.id_prefix} .xlsx
                        {hasActiveFilters ? ` ${t.adminFilteredSuffix}` : ''}
                      </span>
                    </button>
                  ))}
                  {filterEventId === 'all' && (
                    <button
                      type="button"
                      disabled={exportingEventId === '__all__'}
                      onClick={() => handleExportAllEventsExcel(true)}
                      title={t.adminDownloadAllEvents}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 whitespace-nowrap cursor-pointer disabled:opacity-60"
                    >
                      {exportingEventId === '__all__' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {t.adminDownloadAllEvents}
                        {hasActiveFilters ? ` ${t.adminFilteredSuffix}` : ''}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {overview.registrations.some(isPendingReviewReg) && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-xs text-amber-950 space-y-2.5">
                <p className="font-semibold text-sm">
                  {t.adminFlaggedTitle} (
                  {overview.registrations.filter(isPendingReviewReg).length})
                </p>
                <p className="text-amber-900">
                  {t.adminFlaggedDesc}
                </p>
                <div className="space-y-2">
                  {overview.registrations.filter(isPendingReviewReg).map((reg) => {
                    const submitted = ((reg.answers as Record<string, unknown>)?._submitted_profile || {}) as Record<string, string>;
                    const matchedCodes = Array.isArray((reg.answers as Record<string, unknown>)?._matched_registration_codes)
                      ? ((reg.answers as Record<string, unknown>)._matched_registration_codes as string[]).join(', ')
                      : '';
                    return (
                      <div
                        key={reg.id}
                        className="p-3 rounded-xl bg-white border border-amber-200 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="space-y-0.5">
                          <div>
                            <span className="font-mono font-bold text-slate-900">{reg.registration_code}</span>{' '}
                            · <span className="font-semibold">{submitted.participant_name || reg.participant?.participant_name}</span>{' '}
                            ({t.adminParentPrefix} {submitted.parent_name || reg.participant?.parent_name})
                          </div>
                          <div className="text-amber-900">
                            {t.adminSubmittedMobile} {submitted.mobile || reg.participant?.mobile} ·{' '}
                            {t.adminAddressShort} {submitted.address || reg.participant?.address}
                            {matchedCodes ? ` · ${t.adminMatchesExistingIds} ${matchedCodes}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={deletingRowId === reg.id}
                            onClick={() => handleReviewAction(reg, 'approve')}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 cursor-pointer"
                          >
                            {t.adminApprove}
                          </button>
                          <button
                            type="button"
                            disabled={deletingRowId === reg.id}
                            onClick={() => handleReviewAction(reg, 'reject')}
                            className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700 cursor-pointer"
                          >
                            {t.adminReject}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {overview.historicalDuplicates && overview.historicalDuplicates.length > 0 && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-2">
                <p className="font-semibold">
                  {t.adminHistDupTitle} ({overview.historicalDuplicates.length})
                </p>
                <p className="text-amber-900">
                  {t.adminHistDupDesc}
                </p>
                <ul className="space-y-1 text-amber-900">
                  {overview.historicalDuplicates.slice(0, 5).map((dup) => (
                    <li key={dup.identityKey}>
                      <span className="font-semibold">{dup.participantName}</span> ({t.adminParentPrefix}{' '}
                      {dup.parentName}) —{' '}
                      {dup.entries
                        .map((e) => {
                          const evObj = eventMap.get(e.eventId);
                          return `${e.registrationCode} (${evObj ? getLocalizedEventName(evObj, lang) : e.eventName})`;
                        })
                        .join(', ')}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {bulkNotice && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between gap-3">
                <span>{bulkNotice}</span>
                <button
                  type="button"
                  onClick={() => setBulkNotice(null)}
                  className="font-semibold underline cursor-pointer"
                >
                  {t.adminDismiss}
                </button>
              </div>
            )}

            <div className="p-3.5 rounded-2xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-600 tabular-nums">
                {t.adminShowingCountBefore} <strong>{filteredRegistrations.length}</strong>{' '}
                {t.adminShowingCountMiddle}{' '}
                <strong>{overview.registrations.length}</strong> {t.adminShowingCountAfter}
                {selectedIds.length > 0 && ` · ${selectedIds.length} ${t.adminSelectedSuffix}`}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selectedIds.length > 0 && confirmBulkMode !== 'selected' && (
                  <button
                    type="button"
                    onClick={() => setConfirmBulkMode('selected')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t.adminDeleteSelected} ({selectedIds.length})</span>
                  </button>
                )}

                {confirmBulkMode === 'selected' && (
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      disabled={bulkBusy}
                      onClick={() => handleBulkCleanup('selected')}
                      className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
                    >
                      {bulkBusy
                        ? t.adminDeletingBtn
                        : `${t.adminConfirmDeleteBtn} (${selectedIds.length})`}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmBulkMode(null)}
                      className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      {t.cancelBtn}
                    </button>
                  </div>
                )}

                {confirmBulkMode !== 'demo' ? (
                  <button
                    type="button"
                    onClick={() => setConfirmBulkMode('demo')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                    <span>{t.adminCleanUpDemo}</span>
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      disabled={bulkBusy}
                      onClick={() => handleBulkCleanup('demo')}
                      className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
                    >
                      {bulkBusy ? t.adminCleaningBtn : t.adminConfirmDemoCleanup}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmBulkMode(null)}
                      className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      {t.cancelBtn}
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
              {filteredRegistrations.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  {overview.registrations.length === 0
                    ? t.adminNoRegistrationsYet
                    : t.adminNoRegMatchFilters}
                </div>
              ) : (
                <>
                  {/* Mobile registrations cards */}
                  <div className="md:hidden divide-y divide-slate-200">
                    {filteredRegistrations.map((reg) => {
                      const ev = eventMap.get(reg.event_id);
                      const part = reg.participant;
                      const isChecked = selectedIds.includes(reg.id);
                      return (
                        <div key={reg.id} className="p-4 space-y-3 text-xs">
                          <div className="flex items-start justify-between gap-3">
                            <label className="flex items-start gap-2.5 min-w-0 cursor-pointer">
                              <input
                                type="checkbox"
                                aria-label={reg.registration_code}
                                checked={isChecked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedIds((prev) =>
                                      prev.includes(reg.id) ? prev : [...prev, reg.id]
                                    );
                                  } else {
                                    setSelectedIds((prev) =>
                                      prev.filter((id) => id !== reg.id)
                                    );
                                  }
                                }}
                                className="rounded border-slate-300 mt-0.5 w-4 h-4 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono font-bold text-slate-900">
                                    {reg.registration_code}
                                  </span>
                                  <span
                                    className={`text-[11px] font-semibold ${
                                      isPendingReviewReg(reg)
                                        ? 'text-amber-700'
                                        : reg.status === 'cancelled'
                                          ? 'text-rose-700'
                                          : reg.status === 'checked_in'
                                            ? 'text-blue-700'
                                            : 'text-emerald-700'
                                    }`}
                                  >
                                    {getLocalizedRegStatusLabel(reg, t)}
                                  </span>
                                </div>
                                <div className="text-sm font-semibold text-slate-900 mt-0.5">
                                  {part?.participant_name || t.regParticipantLabel}
                                </div>
                              </div>
                            </label>
                            <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
                              {new Date(reg.created_at).toLocaleDateString(
                                lang === 'hi' ? 'hi-IN' : 'en-IN',
                                { timeZone: 'Asia/Kolkata' }
                              )}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-slate-600 pl-6">
                            <div>
                              <span className="text-slate-400">{t.adminDobShort} </span>
                              <span className="tabular-nums">
                                {part?.dob ? formatReadableDate(part.dob, lang) : '—'}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400">{t.adminMobileShort} </span>
                              <span className="font-mono tabular-nums">{part?.mobile || '—'}</span>
                            </div>
                            <div className="col-span-2">
                              <span className="text-slate-400">{t.adminParentShort} </span>
                              <span>{part?.parent_name || '—'}</span>
                            </div>
                            <div className="col-span-2">
                              <span className="text-slate-400">{t.adminEventShort} </span>
                              <span className="font-medium text-slate-800">
                                {ev ? getLocalizedEventName(ev, lang) : reg.event_id} (
                                {getLocalizedCategoryName(
                                  reg.category_name || reg.category_code,
                                  lang
                                )}
                                )
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pl-6">
                            {ev && part && (
                              <button
                                type="button"
                                onClick={() => handleDownloadRowPdf(reg, ev)}
                                className="inline-flex items-center gap-1 px-3 min-h-[38px] rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>{t.adminPdfBtn}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setSelectedRegistration(reg)}
                              className="px-3 min-h-[38px] rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                            >
                              {t.adminEditBtn}
                            </button>
                            {confirmRowDeleteId === reg.id ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={deletingRowId === reg.id}
                                  onClick={() => handleDeleteSingleRow(reg)}
                                  className="px-3 min-h-[38px] rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
                                >
                                  {deletingRowId === reg.id ? '...' : t.adminConfirmShort}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmRowDeleteId(null)}
                                  className="px-3 min-h-[38px] rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
                                >
                                  {t.adminNoShort}
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmRowDeleteId(reg.id)}
                                title={t.adminDeleteRegTooltip}
                                className="inline-flex items-center gap-1 px-3 min-h-[38px] rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>{t.adminDeleteBtn}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                        <tr>
                          <th className="px-3 py-3 w-9">
                            <input
                              type="checkbox"
                              aria-label={t.adminAllEvents}
                              checked={
                                filteredRegistrations.length > 0 &&
                                filteredRegistrations.every((r) =>
                                  selectedIds.includes(r.id)
                                )
                              }
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedIds(filteredRegistrations.map((r) => r.id));
                                } else {
                                  setSelectedIds([]);
                                }
                              }}
                              className="rounded border-slate-300"
                            />
                          </th>
                          <th className="px-3 py-3 whitespace-nowrap">{t.adminColRegId}</th>
                          <th className="px-3 py-3 whitespace-nowrap">{t.adminColChildName}</th>
                          <th className="px-3 py-3 whitespace-nowrap">{t.adminColDob}</th>
                          <th className="px-3 py-3 whitespace-nowrap">{t.adminColParentGuardian}</th>
                          <th className="px-3 py-3 whitespace-nowrap">{t.adminColMobile}</th>
                          <th className="px-3 py-3 whitespace-nowrap">{t.adminColAddressLocality}</th>
                          <th className="px-3 py-3 whitespace-nowrap">{t.adminColEventName}</th>
                          <th className="px-3 py-3 whitespace-nowrap">{t.adminColAgeCategory}</th>
                          <th className="px-3 py-3 whitespace-nowrap">{t.adminColRegDate}</th>
                          <th className="px-3 py-3 whitespace-nowrap">{t.adminColEventDate}</th>
                          <th className="px-3 py-3 text-right whitespace-nowrap">{t.adminColActions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {filteredRegistrations.map((reg) => {
                          const ev = eventMap.get(reg.event_id);
                          const part = reg.participant;
                          const isChecked = selectedIds.includes(reg.id);
                          return (
                            <tr key={reg.id} className="hover:bg-slate-50/70">
                              <td className="px-3 py-3">
                                <input
                                  type="checkbox"
                                  aria-label={reg.registration_code}
                                  checked={isChecked}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setSelectedIds((prev) =>
                                        prev.includes(reg.id) ? prev : [...prev, reg.id]
                                      );
                                    } else {
                                      setSelectedIds((prev) =>
                                        prev.filter((id) => id !== reg.id)
                                      );
                                    }
                                  }}
                                  className="rounded border-slate-300"
                                />
                              </td>
                              <td className="px-3 py-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                                <div>{reg.registration_code}</div>
                                <div
                                  className={`text-[11px] font-sans font-semibold ${
                                    isPendingReviewReg(reg)
                                      ? 'text-amber-700'
                                      : reg.status === 'cancelled'
                                        ? 'text-rose-700'
                                        : reg.status === 'checked_in'
                                          ? 'text-blue-700'
                                          : 'text-emerald-700'
                                  }`}
                                >
                                  {getLocalizedRegStatusLabel(reg, t)}
                                </div>
                              </td>
                              <td className="px-3 py-3 font-semibold text-slate-900 whitespace-nowrap">
                                {part?.participant_name || t.regParticipantLabel}
                              </td>
                              <td className="px-3 py-3 text-slate-600 tabular-nums whitespace-nowrap">
                                {part?.dob ? formatReadableDate(part.dob, lang) : '—'}
                              </td>
                              <td className="px-3 py-3 text-slate-700 whitespace-nowrap">
                                {part?.parent_name || '—'}
                              </td>
                              <td className="px-3 py-3 font-mono text-slate-700 tabular-nums whitespace-nowrap">
                                {part?.mobile || '—'}
                              </td>
                              <td className="px-3 py-3 text-slate-600 max-w-[160px] truncate">
                                {part?.address || t.adminNotProvided}
                              </td>
                              <td className="px-3 py-3 font-medium text-slate-900 whitespace-nowrap">
                                {ev ? getLocalizedEventName(ev, lang) : reg.event_id}
                              </td>
                              <td className="px-3 py-3 text-slate-700 whitespace-nowrap">
                                {getLocalizedCategoryName(
                                  reg.category_name || reg.category_code,
                                  lang
                                )}
                              </td>
                              <td className="px-3 py-3 text-slate-600 tabular-nums whitespace-nowrap">
                                {new Date(reg.created_at).toLocaleDateString(
                                  lang === 'hi' ? 'hi-IN' : 'en-IN',
                                  { timeZone: 'Asia/Kolkata' }
                                )}
                              </td>
                              <td className="px-3 py-3 text-slate-600 tabular-nums whitespace-nowrap">
                                {ev?.event_date ? formatEventDateWithWeekday(ev.event_date, lang) : '—'}
                              </td>
                              <td className="px-3 py-3 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  {ev && part && (
                                    <button
                                      type="button"
                                      onClick={() => handleDownloadRowPdf(reg, ev)}
                                      title={t.adminDownloadPdfTooltip}
                                      className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                                    >
                                      <Download className="w-3.5 h-3.5" />
                                      <span>{t.adminPdfBtn}</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setSelectedRegistration(reg)}
                                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                                  >
                                    {t.adminEditBtn}
                                  </button>
                                  {confirmRowDeleteId === reg.id ? (
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        disabled={deletingRowId === reg.id}
                                        onClick={() => handleDeleteSingleRow(reg)}
                                        className="px-2 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
                                      >
                                        {deletingRowId === reg.id ? '...' : t.adminConfirmShort}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmRowDeleteId(null)}
                                        className="px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
                                      >
                                        {t.adminNoShort}
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmRowDeleteId(reg.id)}
                                      title={t.adminDeleteRegTooltip}
                                      className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: Events, Rules & Age Categories */}
        {activeTab === 'events' && overview && (
          <AdminEventsManager
            events={overview.events}
            accessToken={accessToken}
            onRefresh={() => {
              fetchOverview(accessToken);
              onPortalDataChanged();
            }}
            onExportEventExcel={(ev) => handleExportExcel(ev, false)}
            onExportAllEventsExcel={() => handleExportAllEventsExcel(false)}
            exportingAllEvents={exportingEventId === '__all__'}
          />
        )}

        {/* TAB 4: Non-Destructive Supabase Database Setup */}
        {activeTab === 'database' && (
          <div className="space-y-6">
            <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {t.adminDbConnectedTitle}
                </h2>
                <p className="text-xs text-slate-500">
                  {t.adminDbConnectedSubtitle}
                </p>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {[
                  { name: 'events', ready: true },
                  { name: 'event_age_categories', ready: true },
                  { name: 'event_questions', ready: true },
                  { name: 'participants', ready: true },
                  { name: 'registrations', ready: true },
                  {
                    name: `event_rules ${t.adminOptionalTag}`,
                    ready: Boolean(overview?.rulesTableReady),
                  },
                ].map((table) => (
                  <div
                    key={table.name}
                    className={`p-3.5 rounded-xl border text-xs ${
                      table.ready
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-amber-50 border-amber-200 text-amber-900'
                    }`}
                  >
                    <div className="font-mono font-bold">{table.name}</div>
                    <div className="mt-1">
                      {table.ready ? t.adminDbConnectedShort : t.adminDbOptionalMissing}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    {t.adminSqlTitle}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {t.adminSqlEnhancementDesc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopySql}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                >
                  {copiedSql ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>{t.adminCopied}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{t.adminCopySqlScript}</span>
                    </>
                  )}
                </button>
              </div>

              <pre className="p-4 rounded-xl bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto max-h-80 leading-relaxed">
                {NON_DESTRUCTIVE_SCHEMA_SQL}
              </pre>
            </div>
          </div>
        )}
      </main>

      {selectedRegistration && (
        <AdminRegistrationModal
          registration={selectedRegistration}
          event={eventMap.get(selectedRegistration.event_id) || null}
          accessToken={accessToken}
          onClose={() => setSelectedRegistration(null)}
          onUpdated={() => {
            if (accessToken) fetchOverview(accessToken);
            onPortalDataChanged();
          }}
        />
      )}
    </div>
  );
}
