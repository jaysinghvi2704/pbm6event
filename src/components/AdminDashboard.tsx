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
import type {
  AdminStatistics,
  HistoricalDuplicateGroup,
  PortalBootstrapResponse,
  PortalEvent,
  RegistrationRecord,
} from '../types/portal';
import { formatReadableDate } from '../utils/eligibility';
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

export function AdminDashboard({
  supabaseConfigured,
  portalData,
  onPortalDataChanged,
}: AdminDashboardProps) {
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
        setOverviewError(`Server returned an invalid response (HTTP ${res.status}).`);
        return;
      }
      const data = await res.json();
      if (res.status === 401) {
        setAccessToken(null);
        setOverview(null);
        return;
      }
      if (!res.ok) {
        setOverviewError(data.error || 'Failed to load admin dashboard.');
        return;
      }
      setOverview(data as AdminOverviewData);
    } catch {
      setOverviewError('Network error loading admin data.');
    } finally {
      setLoadingOverview(false);
    }
  }, []);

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
        setLoginError(`Authentication endpoint unavailable (HTTP ${res.status}). Verify Netlify Functions are deployed.`);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || 'Authentication failed.');
        return;
      }
      setAccessToken(data.accessToken);
      setAdminEmail(data.user?.email || loginEmail.trim());
      setLoginPassword('');
    } catch {
      setLoginError('Unable to reach server for authentication.');
    } finally {
      setLoginLoading(false);
    }
  }

  function handleLogout() {
    setAccessToken(null);
    setOverview(null);
    setAdminEmail('');
  }

  async function handleExportAllEventsExcel(applyActiveFilters = false) {
    if (!accessToken) return;
    setExportingEventId('__all__');
    setOverviewError(null);
    try {
      const params = new URLSearchParams();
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
        setOverviewError(errData.error || 'Excel export failed.');
        return;
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = 'Pushp-Baal-Mela-6_All-Events.xlsx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch {
      setOverviewError('Failed to download all events Excel file.');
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
        setOverviewError(errData.error || 'Excel export failed.');
        return;
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      const safeTitle = event.name.replace(/[^a-zA-Z0-9]+/g, '-');
      a.download = `Pushp-Baal-Mela-6_${event.id_prefix}_${safeTitle}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch {
      setOverviewError('Failed to download Excel file.');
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
        setOverviewError(data.error || 'Failed to delete registration.');
        return;
      }
      setConfirmRowDeleteId(null);
      setSelectedIds((prev) => prev.filter((id) => id !== reg.id));
      setBulkNotice(
        `Deleted ${reg.registration_code}${
          data.participantDeleted ? ' and removed unreferenced participant record.' : '.'
        }`
      );
      await fetchOverview(accessToken);
      onPortalDataChanged();
    } catch {
      setOverviewError('Network error deleting registration.');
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
        setOverviewError(data.error || 'Failed to update review status.');
        return;
      }
      setBulkNotice(
        action === 'approve'
          ? `Approved flagged registration ${reg.registration_code}.`
          : `Cancelled flagged registration ${reg.registration_code}.`
      );
      await fetchOverview(accessToken);
      onPortalDataChanged();
    } catch {
      setOverviewError('Network error updating registration review status.');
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
        setOverviewError(data.error || 'Bulk cleanup failed.');
        return;
      }
      setSelectedIds([]);
      setConfirmBulkMode(null);
      setBulkNotice(
        `Removed ${data.deletedCount ?? 0} registration(s) and cleaned up ${data.deletedParticipantsCount ?? 0} unreferenced participant record(s).`
      );
      await fetchOverview(accessToken);
      onPortalDataChanged();
    } catch {
      setOverviewError('Network error during bulk cleanup.');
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
              Administrator Login
            </h1>
            <p className="text-sm text-slate-600">
              Sign in with your Supabase administrator credentials to manage Pushp Baal Mela 6.0 registrations, events, and exports.
            </p>
          </div>

          {apiUnreachable ? (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-2">
              <p className="font-semibold">Backend API Unreachable</p>
              <p>
                {portalData?.setupError ||
                  'Unable to reach the server API (/api/portal). Verify Netlify Functions and environment variables.'}
              </p>
              <button
                type="button"
                onClick={onPortalDataChanged}
                className="px-3 py-1.5 rounded-lg bg-rose-700 text-white font-semibold cursor-pointer"
              >
                Retry Connection
              </button>
            </div>
          ) : !isConfigured ? (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
              <p className="font-semibold">Supabase Environment Variables Not Configured</p>
              <p>
                {portalData?.setupError || (
                  <>
                    Add <code className="font-mono">SUPABASE_URL</code>,{' '}
                    <code className="font-mono">SUPABASE_ANON_KEY</code>, and{' '}
                    <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code> (or{' '}
                    <code className="font-mono">SUPABASE_SECRET_KEY</code>) in your host environment variables to enable authentication.
                  </>
                )}
              </p>
            </div>
          ) : null}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Administrator Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="committee@example.org"
                className="w-full px-3.5 min-h-[44px] py-2.5 rounded-xl border border-slate-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter password"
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
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Sign In to Admin Dashboard</span>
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
                Signed in as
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
              <span>Sign Out</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-1.5 lg:gap-1">
            {[
              { id: 'overview', label: 'Overview & Stats', icon: BarChart3 },
              { id: 'registrations', label: 'Registrations', icon: Users },
              { id: 'events', label: 'Events & Rules', icon: Settings2 },
              { id: 'database', label: 'Database Setup', icon: Database },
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
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-5 sm:space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500">
              <span>Admin Dashboard</span>
              <span aria-hidden="true"> / </span>
              <span className="text-slate-900 font-semibold capitalize">
                {activeTab === 'events' ? 'Events & Rules' : activeTab}
              </span>
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-900 mt-0.5">
              {activeTab === 'overview' && 'Registration Overview & Statistics'}
              {activeTab === 'registrations' && 'Participant Registration Management'}
              {activeTab === 'events' && 'Events, Age Categories & Rules'}
              {activeTab === 'database' && 'Supabase Integration & Schema'}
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
            <span>Refresh Data</span>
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
                <span className="text-xs text-slate-500">Total Registrations</span>
                <p className="font-display text-3xl font-bold text-slate-900 mt-1 tabular-nums">
                  {overview.statistics.totalRegistrations}
                </p>
                <span className="text-xs text-slate-500 mt-1 block tabular-nums">
                  {overview.statistics.confirmedRegistrations} active ·{' '}
                  {overview.statistics.checkedInRegistrations} checked in ·{' '}
                  {overview.statistics.cancelledRegistrations} cancelled
                </span>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200">
                <span className="text-xs text-slate-500">Registrations Today (IST)</span>
                <p className="font-display text-3xl font-bold text-slate-900 mt-1 tabular-nums">
                  {overview.statistics.registrationsToday}
                </p>
                <span className="text-xs text-slate-500 mt-1 block">
                  Submitted today
                </span>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200">
                <span className="text-xs text-slate-500">Events Status</span>
                <p className="font-display text-3xl font-bold text-slate-900 mt-1 tabular-nums">
                  {overview.statistics.openEvents} / {overview.statistics.totalEvents}
                </p>
                <span className="text-xs text-slate-500 mt-1 block tabular-nums">
                  {overview.statistics.openEvents} open · {overview.statistics.closedEvents} closed
                </span>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200">
                <span className="text-xs text-slate-500">Day-wise Breakdown</span>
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
                      <span>{day.label}</span>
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
                    Per-Event, Age-Category Counts &amp; Separate Excel Exports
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
                  <span>Download All Events</span>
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
                              {evStat.isOpen ? 'Open' : 'Disabled'}
                            </span>
                            <span className="text-slate-400">·</span>
                            <span className="text-slate-600">{formatReadableDate(evStat.eventDate)}</span>
                          </div>
                          <div className="font-medium text-slate-900 text-sm mt-0.5">
                            {evStat.eventName}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                            {evStat.categories
                              .map((c) => `${c.categoryName}: ${c.count}`)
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
                          <span>Download .xlsx</span>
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
                      <th className="px-4 py-3">Prefix</th>
                      <th className="px-4 py-3">Event &amp; Age Categories</th>
                      <th className="px-4 py-3">Event Date</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Active Count</th>
                      <th className="px-4 py-3 text-right">Excel Export</th>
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
                              {evStat.eventName}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                              {evStat.categories
                                .map((c) => `${c.categoryName}: ${c.count}`)
                                .join(' · ')}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                            {formatReadableDate(evStat.eventDate)}
                          </td>
                          <td className="px-4 py-3 text-xs font-semibold">
                            <span
                              className={
                                evStat.isOpen ? 'text-emerald-700' : 'text-slate-500'
                              }
                            >
                              {evStat.isOpen ? 'Open' : 'Disabled'}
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
                                <span>Download .xlsx</span>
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
                    Latest Registrations
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('registrations')}
                  className="text-xs font-semibold text-slate-700 hover:text-slate-900 underline cursor-pointer"
                >
                  View All Registrations
                </button>
              </div>

              {overview.statistics.latestRegistrations.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  No registrations recorded yet.
                </div>
              ) : (
                <>
                  <div className="md:hidden divide-y divide-slate-200">
                    {overview.statistics.latestRegistrations.map((item) => (
                      <div key={item.id} className="p-4 space-y-1 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-slate-900">
                            {item.registrationCode}
                          </span>
                          <span className="text-slate-500 tabular-nums">
                            {new Date(item.createdAt).toLocaleString('en-IN', {
                              timeZone: 'Asia/Kolkata',
                            })}
                          </span>
                        </div>
                        <div className="text-sm font-semibold text-slate-900">
                          {item.participantName}
                        </div>
                        <div className="text-slate-600 tabular-nums">
                          {item.parentName} · {item.mobile}
                        </div>
                        <div className="text-slate-700">
                          {item.eventName} ({item.categoryName})
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                        <tr>
                          <th className="px-4 py-3">Reg ID</th>
                          <th className="px-4 py-3">Child Name</th>
                          <th className="px-4 py-3">Parent &amp; Mobile</th>
                          <th className="px-4 py-3">Event &amp; Category</th>
                          <th className="px-4 py-3">Registered (IST)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {overview.statistics.latestRegistrations.map((item) => (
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
                              {item.eventName} ({item.categoryName})
                            </td>
                            <td className="px-4 py-3 text-slate-600 tabular-nums whitespace-nowrap">
                              {new Date(item.createdAt).toLocaleString('en-IN', {
                                timeZone: 'Asia/Kolkata',
                              })}
                            </td>
                          </tr>
                        ))}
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
                    placeholder="Child name, mobile, or Registration ID..."
                    className="w-full pl-9 pr-3 min-h-[42px] sm:min-h-0 py-2 rounded-xl border border-slate-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>

                <select
                  value={filterEventId}
                  onChange={(e) => {
                    setFilterEventId(e.target.value);
                    setFilterCategoryCode('all');
                  }}
                  aria-label="Filter by event"
                  className="w-full min-w-0 px-3 min-h-[42px] sm:min-h-0 py-2 rounded-xl border border-slate-300 text-base sm:text-sm bg-white"
                >
                  <option value="all">All Events</option>
                  {overview.events.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                    </option>
                  ))}
                </select>

                <select
                  value={filterCategoryCode}
                  onChange={(e) => setFilterCategoryCode(e.target.value)}
                  aria-label="Filter by age category"
                  className="w-full min-w-0 px-3 min-h-[42px] sm:min-h-0 py-2 rounded-xl border border-slate-300 text-base sm:text-sm bg-white"
                >
                  <option value="all">All Age Categories</option>
                  {availableCategoryCodes.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>

                <select
                  value={filterEventDate}
                  onChange={(e) => setFilterEventDate(e.target.value)}
                  aria-label="Filter by event date"
                  className="w-full min-w-0 px-3 min-h-[42px] sm:min-h-0 py-2 rounded-xl border border-slate-300 text-base sm:text-sm bg-white"
                >
                  <option value="">All Event Dates</option>
                  {availableEventDates.map((d) => (
                    <option key={d} value={d}>
                      {formatReadableDate(d)}
                    </option>
                  ))}
                </select>

                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  aria-label="Filter by status"
                  className="w-full min-w-0 px-3 min-h-[42px] sm:min-h-0 py-2 rounded-xl border border-slate-300 text-base sm:text-sm bg-white"
                >
                  <option value="all">All Statuses</option>
                  <option value="registered">Registered</option>
                  <option value="pending_review">Pending Review</option>
                  <option value="checked_in">Checked In</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <label htmlFor="filter-reg-date" className="font-semibold text-slate-600">
                    Registration Date:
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
                      Clear Filters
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
                      onClick={() => handleExportExcel(ev, true)}
                      title={`Export filtered ${ev.name} registrations to Excel`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 whitespace-nowrap cursor-pointer"
                    >
                      {exportingEventId === ev.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {ev.id_prefix} .xlsx{hasActiveFilters ? ' (Filtered)' : ''}
                      </span>
                    </button>
                  ))}
                  {filterEventId === 'all' && (
                    <button
                      type="button"
                      disabled={exportingEventId === '__all__'}
                      onClick={() => handleExportAllEventsExcel(true)}
                      title="Download all four events in one workbook (one sheet per event)"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 whitespace-nowrap cursor-pointer disabled:opacity-60"
                    >
                      {exportingEventId === '__all__' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                      )}
                      <span>
                        Download All Events{hasActiveFilters ? ' (Filtered)' : ''}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {overview.registrations.some(isPendingReviewReg) && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-xs text-amber-950 space-y-2.5">
                <p className="font-semibold text-sm">
                  Submissions Flagged for Admin Review ({overview.registrations.filter(isPendingReviewReg).length})
                </p>
                <p className="text-amber-900">
                  These registrations matched an existing Child Name + Parent Name with a different mobile number and address. Review and approve or reject them below.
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
                            (Parent: {submitted.parent_name || reg.participant?.parent_name})
                          </div>
                          <div className="text-amber-900">
                            Submitted Mobile: {submitted.mobile || reg.participant?.mobile} · Address: {submitted.address || reg.participant?.address}
                            {matchedCodes ? ` · Matches existing ID(s): ${matchedCodes}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={deletingRowId === reg.id}
                            onClick={() => handleReviewAction(reg, 'approve')}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={deletingRowId === reg.id}
                            onClick={() => handleReviewAction(reg, 'reject')}
                            className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700 cursor-pointer"
                          >
                            Reject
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
                  Historical Duplicate Entries Detected ({overview.historicalDuplicates.length})
                </p>
                <p className="text-amber-900">
                  These records were preserved for committee review. New duplicate registrations across events are strictly blocked.
                </p>
                <ul className="space-y-1 text-amber-900">
                  {overview.historicalDuplicates.slice(0, 5).map((dup) => (
                    <li key={dup.identityKey}>
                      <span className="font-semibold">{dup.participantName}</span> (Parent:{' '}
                      {dup.parentName}) —{' '}
                      {dup.entries
                        .map((e) => `${e.registrationCode} (${e.eventName})`)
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
                  Dismiss
                </button>
              </div>
            )}

            <div className="p-3.5 rounded-2xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-600 tabular-nums">
                Showing <strong>{filteredRegistrations.length}</strong> of{' '}
                <strong>{overview.registrations.length}</strong> registration(s)
                {selectedIds.length > 0 && ` · ${selectedIds.length} selected`}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selectedIds.length > 0 && confirmBulkMode !== 'selected' && (
                  <button
                    type="button"
                    onClick={() => setConfirmBulkMode('selected')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Selected ({selectedIds.length})</span>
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
                      {bulkBusy ? 'Deleting...' : `Confirm Delete (${selectedIds.length})`}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmBulkMode(null)}
                      className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      Cancel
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
                    <span>Clean Up Demo Registrations</span>
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      disabled={bulkBusy}
                      onClick={() => handleBulkCleanup('demo')}
                      className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
                    >
                      {bulkBusy ? 'Cleaning...' : 'Confirm Demo Cleanup'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmBulkMode(null)}
                      className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
              {filteredRegistrations.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  {overview.registrations.length === 0
                    ? 'No participant registrations recorded yet.'
                    : 'No registrations match the current search and filters.'}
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
                                aria-label={`Select registration ${reg.registration_code}`}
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
                                    className={`text-[11px] font-semibold capitalize ${
                                      isPendingReviewReg(reg)
                                        ? 'text-amber-700'
                                        : reg.status === 'cancelled'
                                          ? 'text-rose-700'
                                          : reg.status === 'checked_in'
                                            ? 'text-blue-700'
                                            : 'text-emerald-700'
                                    }`}
                                  >
                                    {isPendingReviewReg(reg) ? 'pending review' : reg.status.replace('_', ' ')}
                                  </span>
                                </div>
                                <div className="text-sm font-semibold text-slate-900 mt-0.5">
                                  {part?.participant_name || 'Participant'}
                                </div>
                              </div>
                            </label>
                            <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
                              {new Date(reg.created_at).toLocaleDateString('en-IN', {
                                timeZone: 'Asia/Kolkata',
                              })}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-slate-600 pl-6">
                            <div>
                              <span className="text-slate-400">DOB: </span>
                              <span className="tabular-nums">
                                {part?.dob ? formatReadableDate(part.dob) : '—'}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400">Mobile: </span>
                              <span className="font-mono tabular-nums">{part?.mobile || '—'}</span>
                            </div>
                            <div className="col-span-2">
                              <span className="text-slate-400">Parent: </span>
                              <span>{part?.parent_name || '—'}</span>
                            </div>
                            <div className="col-span-2">
                              <span className="text-slate-400">Event: </span>
                              <span className="font-medium text-slate-800">
                                {ev?.name || reg.event_id} ({reg.category_name || reg.category_code})
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pl-6">
                            {ev && part && (
                              <button
                                type="button"
                                onClick={() => {
                                  const matchingCat =
                                    ev.age_categories.find(
                                      (c) => c.category_code === reg.category_code
                                    ) || null;
                                  downloadRegistrationReceiptPdf({
                                    registration: reg,
                                    participant: part,
                                    event: ev,
                                    ageCategory: matchingCat,
                                  });
                                }}
                                className="inline-flex items-center gap-1 px-3 min-h-[38px] rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>PDF</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setSelectedRegistration(reg)}
                              className="px-3 min-h-[38px] rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                            >
                              Edit
                            </button>
                            {confirmRowDeleteId === reg.id ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={deletingRowId === reg.id}
                                  onClick={() => handleDeleteSingleRow(reg)}
                                  className="px-3 min-h-[38px] rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
                                >
                                  {deletingRowId === reg.id ? '...' : 'Confirm'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmRowDeleteId(null)}
                                  className="px-3 min-h-[38px] rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
                                >
                                  No
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmRowDeleteId(reg.id)}
                                title="Delete Registration"
                                className="inline-flex items-center gap-1 px-3 min-h-[38px] rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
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
                              aria-label="Select all filtered registrations"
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
                          <th className="px-3 py-3 whitespace-nowrap">Registration ID</th>
                          <th className="px-3 py-3 whitespace-nowrap">Child Name</th>
                          <th className="px-3 py-3 whitespace-nowrap">Date of Birth</th>
                          <th className="px-3 py-3 whitespace-nowrap">Parent / Guardian</th>
                          <th className="px-3 py-3 whitespace-nowrap">Mobile</th>
                          <th className="px-3 py-3 whitespace-nowrap">Address / Locality</th>
                          <th className="px-3 py-3 whitespace-nowrap">Event Name</th>
                          <th className="px-3 py-3 whitespace-nowrap">Age Category</th>
                          <th className="px-3 py-3 whitespace-nowrap">Reg. Date</th>
                          <th className="px-3 py-3 whitespace-nowrap">Event Date</th>
                          <th className="px-3 py-3 text-right whitespace-nowrap">Actions</th>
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
                                  aria-label={`Select registration ${reg.registration_code}`}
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
                                  className={`text-[11px] font-sans font-semibold capitalize ${
                                    isPendingReviewReg(reg)
                                      ? 'text-amber-700'
                                      : reg.status === 'cancelled'
                                        ? 'text-rose-700'
                                        : reg.status === 'checked_in'
                                          ? 'text-blue-700'
                                          : 'text-emerald-700'
                                  }`}
                                >
                                  {isPendingReviewReg(reg) ? 'pending review' : reg.status.replace('_', ' ')}
                                </div>
                              </td>
                              <td className="px-3 py-3 font-semibold text-slate-900 whitespace-nowrap">
                                {part?.participant_name || 'Participant'}
                              </td>
                              <td className="px-3 py-3 text-slate-600 tabular-nums whitespace-nowrap">
                                {part?.dob ? formatReadableDate(part.dob) : '—'}
                              </td>
                              <td className="px-3 py-3 text-slate-700 whitespace-nowrap">
                                {part?.parent_name || '—'}
                              </td>
                              <td className="px-3 py-3 font-mono text-slate-700 tabular-nums whitespace-nowrap">
                                {part?.mobile || '—'}
                              </td>
                              <td className="px-3 py-3 text-slate-600 max-w-[160px] truncate">
                                {part?.address || 'Not Provided'}
                              </td>
                              <td className="px-3 py-3 font-medium text-slate-900 whitespace-nowrap">
                                {ev?.name || reg.event_id}
                              </td>
                              <td className="px-3 py-3 text-slate-700 whitespace-nowrap">
                                {reg.category_name || reg.category_code}
                              </td>
                              <td className="px-3 py-3 text-slate-600 tabular-nums whitespace-nowrap">
                                {new Date(reg.created_at).toLocaleDateString('en-IN', {
                                  timeZone: 'Asia/Kolkata',
                                })}
                              </td>
                              <td className="px-3 py-3 text-slate-600 tabular-nums whitespace-nowrap">
                                {ev?.event_date ? formatReadableDate(ev.event_date) : '—'}
                              </td>
                              <td className="px-3 py-3 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  {ev && part && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const matchingCat =
                                          ev.age_categories.find(
                                            (c) => c.category_code === reg.category_code
                                          ) || null;
                                        downloadRegistrationReceiptPdf({
                                          registration: reg,
                                          participant: part,
                                          event: ev,
                                          ageCategory: matchingCat,
                                        });
                                      }}
                                      title="Download PDF Receipt"
                                      className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                                    >
                                      <Download className="w-3.5 h-3.5" />
                                      <span>PDF</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setSelectedRegistration(reg)}
                                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                                  >
                                    Edit
                                  </button>
                                  {confirmRowDeleteId === reg.id ? (
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        disabled={deletingRowId === reg.id}
                                        onClick={() => handleDeleteSingleRow(reg)}
                                        className="px-2 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
                                      >
                                        {deletingRowId === reg.id ? '...' : 'Confirm'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmRowDeleteId(null)}
                                        className="px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
                                      >
                                        No
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmRowDeleteId(reg.id)}
                                      title="Delete Registration"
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
                  Existing Supabase Tables Connected
                </h2>
                <p className="text-xs text-slate-500">
                  Connected directly to your existing database schema without altering or dropping tables.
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
                    name: 'event_rules (optional)',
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
                      {table.ready ? 'Connected' : 'Optional — run SQL below to install'}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Optional Non-Destructive SQL Enhancement
                  </h2>
                  <p className="text-xs text-slate-500">
                    Adds event_rules, private storage bucket, and atomic cleanup functions.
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
                      <span>Copied SQL</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy SQL Script</span>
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
