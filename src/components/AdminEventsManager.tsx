import { useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  FileSpreadsheet,
  HelpCircle,
  ListOrdered,
  Loader2,
  Pencil,
  Plus,
  Power,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  EventAgeCategory,
  EventQuestion,
  PortalEvent,
  QuestionFieldType,
} from '../types/portal';
import { formatReadableDate, formatTime12h } from '../utils/eligibility';

interface AdminEventsManagerProps {
  events: PortalEvent[];
  accessToken: string;
  onRefresh: () => void;
  onExportEventExcel: (event: PortalEvent) => void;
  onExportAllEventsExcel?: () => void;
  exportingAllEvents?: boolean;
}

export function AdminEventsManager({
  events,
  accessToken,
  onRefresh,
  onExportEventExcel,
  onExportAllEventsExcel,
  exportingAllEvents = false,
}: AdminEventsManagerProps) {
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Edit event modal state
  const [editingEvent, setEditingEvent] = useState<{
    id: string;
    name: string;
    subtitle: string;
    event_date: string;
    reporting_time: string;
    start_time: string;
    venue: string;
    id_prefix: string;
    registration_open: boolean;
  } | null>(null);
  const [eventSaving, setEventSaving] = useState(false);

  // Rules & guidelines manager modal state
  const [rulesEvent, setRulesEvent] = useState<PortalEvent | null>(null);
  const [ruleDraft, setRuleDraft] = useState('');
  const [ruleEditIndex, setRuleEditIndex] = useState<number | null>(null);
  const [rulesSaving, setRulesSaving] = useState(false);

  // Age categories drawer state
  const [ageCatEvent, setAgeCatEvent] = useState<PortalEvent | null>(null);
  const [ageCatForm, setAgeCatForm] = useState<{
    id?: number;
    category_code: string;
    category_name: string;
    dob_start: string;
    dob_end: string;
  }>({
    category_code: '',
    category_name: '',
    dob_start: '',
    dob_end: '',
  });
  const [ageCatSaving, setAgeCatSaving] = useState(false);

  // Questions manager modal state
  const [questionsEvent, setQuestionsEvent] = useState<PortalEvent | null>(null);
  const [questionForm, setQuestionForm] = useState<{
    id?: number;
    question_key: string;
    label: string;
    field_type: QuestionFieldType;
    optionsText: string;
    required: boolean;
    sort_order: number;
    is_active: boolean;
  }>({
    question_key: '',
    label: '',
    field_type: 'text',
    optionsText: '',
    required: true,
    sort_order: 1,
    is_active: true,
  });
  const [questionSaving, setQuestionSaving] = useState(false);

  async function handleToggleEvent(ev: PortalEvent) {
    setError(null);
    setBusyId(ev.id);
    try {
      const res = await fetch(`/api/admin/events/${ev.id}/toggle`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          registration_open: !ev.registration_open,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to toggle event status.');
        return;
      }
      onRefresh();
    } catch {
      setError('Network error updating event toggle.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveEvent(e: FormEvent) {
    e.preventDefault();
    if (!editingEvent) return;
    setEventSaving(true);
    setError(null);

    try {
      const res = await fetch(`/api/admin/events/${editingEvent.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          name: editingEvent.name.trim(),
          subtitle: editingEvent.subtitle.trim(),
          event_date: editingEvent.event_date,
          reporting_time: editingEvent.reporting_time.trim(),
          start_time: editingEvent.start_time.trim(),
          venue: editingEvent.venue.trim(),
          id_prefix: editingEvent.id_prefix.trim().toUpperCase(),
          registration_open: editingEvent.registration_open,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to save event.');
        return;
      }
      setEditingEvent(null);
      onRefresh();
    } catch {
      setError('Network error saving event.');
    } finally {
      setEventSaving(false);
    }
  }

  async function persistEventRules(eventId: string, nextRules: string[]): Promise<boolean> {
    setRulesSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/events/${eventId}/rules`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ rules: nextRules }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to save event rules.');
        return false;
      }
      onRefresh();
      return true;
    } catch {
      setError('Network error saving event rules.');
      return false;
    } finally {
      setRulesSaving(false);
    }
  }

  async function handleSubmitRule(e: FormEvent) {
    e.preventDefault();
    if (!activeRulesEvent) return;
    const cleanText = ruleDraft.replace(/\r\n/g, '\n').trim();
    if (!cleanText) return;

    const current = [...activeRulesEvent.rules];
    if (ruleEditIndex !== null && ruleEditIndex >= 0 && ruleEditIndex < current.length) {
      current[ruleEditIndex] = cleanText;
    } else {
      current.push(cleanText);
    }

    const ok = await persistEventRules(activeRulesEvent.id, current);
    if (ok) {
      setRuleDraft('');
      setRuleEditIndex(null);
    }
  }

  async function handleDeleteRule(index: number) {
    if (!activeRulesEvent) return;
    const next = activeRulesEvent.rules.filter((_, i) => i !== index);
    const ok = await persistEventRules(activeRulesEvent.id, next);
    if (ok && ruleEditIndex !== null) {
      setRuleDraft('');
      setRuleEditIndex(null);
    }
  }

  async function handleMoveRule(index: number, direction: -1 | 1) {
    if (!activeRulesEvent) return;
    const target = index + direction;
    const next = [...activeRulesEvent.rules];
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    const ok = await persistEventRules(activeRulesEvent.id, next);
    if (ok && ruleEditIndex === index) {
      setRuleEditIndex(target);
    } else if (ok && ruleEditIndex === target) {
      setRuleEditIndex(index);
    }
  }

  async function handleSaveAgeCategory(e: FormEvent) {
    e.preventDefault();
    if (!ageCatEvent) return;
    setAgeCatSaving(true);
    setError(null);

    try {
      const isEdit = Boolean(ageCatForm.id);
      const url = isEdit
        ? `/api/admin/age-categories/${ageCatForm.id}`
        : `/api/admin/events/${ageCatEvent.id}/age-categories`;
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(ageCatForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to save age category.');
        return;
      }
      setAgeCatForm({
        category_code: '',
        category_name: '',
        dob_start: '',
        dob_end: '',
      });
      onRefresh();
    } catch {
      setError('Network error saving age category.');
    } finally {
      setAgeCatSaving(false);
    }
  }

  async function handleDeleteAgeCategory(id: number) {
    setError(null);
    try {
      const res = await fetch(`/api/admin/age-categories/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Failed to delete age category.');
        return;
      }
      onRefresh();
    } catch {
      setError('Network error deleting age category.');
    }
  }

  async function handleSaveQuestion(e: FormEvent) {
    e.preventDefault();
    if (!questionsEvent) return;
    setQuestionSaving(true);
    setError(null);

    const options =
      questionForm.field_type === 'select'
        ? questionForm.optionsText
            .split(',')
            .map((o) => o.trim())
            .filter(Boolean)
        : [];

    try {
      const isEdit = Boolean(questionForm.id);
      const url = isEdit
        ? `/api/admin/questions/${questionForm.id}`
        : `/api/admin/events/${questionsEvent.id}/questions`;
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          question_key: questionForm.question_key.trim(),
          label: questionForm.label.trim(),
          field_type: questionForm.field_type,
          options,
          required: questionForm.required,
          sort_order: questionForm.sort_order,
          is_active: questionForm.is_active,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not save question.');
        return;
      }
      setQuestionForm({
        question_key: '',
        label: '',
        field_type: 'text',
        optionsText: '',
        required: true,
        sort_order: (questionsEvent.questions?.length || 0) + 1,
        is_active: true,
      });
      onRefresh();
    } catch {
      setError('Network error saving question.');
    } finally {
      setQuestionSaving(false);
    }
  }

  async function handleDeleteQuestion(qId: number) {
    setError(null);
    try {
      const res = await fetch(`/api/admin/questions/${qId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Failed to delete question.');
        return;
      }
      onRefresh();
    } catch {
      setError('Network error deleting question.');
    }
  }

  const activeAgeEvent = ageCatEvent
    ? events.find((e) => e.id === ageCatEvent.id) || ageCatEvent
    : null;
  const activeRulesEvent = rulesEvent
    ? events.find((e) => e.id === rulesEvent.id) || rulesEvent
    : null;
  const activeQuestionsEvent = questionsEvent
    ? events.find((e) => e.id === questionsEvent.id) || questionsEvent
    : null;

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-800 flex items-center justify-between gap-3"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Events, Age Categories, Rules & Questions
            </h2>
            <p className="text-xs text-slate-500">
              Toggle registrations per event, manage DOB cutoffs, edit rules & questions, and export separate Excel sheets.
            </p>
          </div>
          {onExportAllEventsExcel && (
            <button
              type="button"
              disabled={exportingAllEvents}
              onClick={onExportAllEventsExcel}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {exportingAllEvents ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-3.5 h-3.5" />
              )}
              <span>Download All Events</span>
            </button>
          )}
        </div>

        {/* Mobile event cards */}
        <div className="md:hidden divide-y divide-slate-200">
          {events.map((ev) => (
            <div key={ev.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-700">
                      {ev.id_prefix}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{ev.registration_count} reg.</span>
                  </div>
                  <div className="font-semibold text-slate-900 mt-0.5">{ev.name}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {formatReadableDate(ev.event_date)} · {formatTime12h(ev.start_time)}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {ev.age_categories.length} age{' '}
                    {ev.age_categories.length === 1 ? 'category' : 'categories'} ·{' '}
                    {ev.rules.length} {ev.rules.length === 1 ? 'rule' : 'rules'}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busyId === ev.id}
                  onClick={() => handleToggleEvent(ev)}
                  className={`inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-lg text-xs font-semibold cursor-pointer transition-colors shrink-0 ${
                    ev.registration_open
                      ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>{ev.registration_open ? 'Enabled' : 'Disabled'}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAgeCatEvent(ev)}
                  className="inline-flex items-center gap-1 px-3 min-h-[38px] rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Age Groups</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRulesEvent(ev);
                    setRuleDraft('');
                    setRuleEditIndex(null);
                  }}
                  className="inline-flex items-center gap-1 px-3 min-h-[38px] rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <ListOrdered className="w-3.5 h-3.5" />
                  <span>Rules</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuestionsEvent(ev);
                    setQuestionForm({
                      question_key: '',
                      label: '',
                      field_type: 'text',
                      optionsText: '',
                      required: true,
                      sort_order: ev.questions.length + 1,
                      is_active: true,
                    });
                  }}
                  className="inline-flex items-center gap-1 px-3 min-h-[38px] rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Questions</span>
                </button>
                <button
                  type="button"
                  onClick={() => onExportEventExcel(ev)}
                  className="inline-flex items-center gap-1 px-3 min-h-[38px] rounded-lg border border-slate-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Excel</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setEditingEvent({
                      id: ev.id,
                      name: ev.name,
                      subtitle: ev.subtitle,
                      event_date: ev.event_date,
                      reporting_time: ev.reporting_time,
                      start_time: ev.start_time,
                      venue: ev.venue,
                      id_prefix: ev.id_prefix,
                      registration_open: ev.registration_open,
                    })
                  }
                  className="inline-flex items-center gap-1 px-3 min-h-[38px] rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Prefix</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Date & Time</th>
                <th className="px-4 py-3 text-right">Reg. Count</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {events.map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                    {ev.id_prefix}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{ev.name}</div>
                    <div className="text-xs text-slate-500">
                      {ev.age_categories.length} age{' '}
                      {ev.age_categories.length === 1 ? 'category' : 'categories'} ·{' '}
                      {ev.questions.length}{' '}
                      {ev.questions.length === 1 ? 'question' : 'questions'} ·{' '}
                      {ev.rules.length} {ev.rules.length === 1 ? 'rule' : 'rules'}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                    <div className="font-medium text-slate-900">
                      {formatReadableDate(ev.event_date)}
                    </div>
                    <div>{formatTime12h(ev.start_time)}</div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs font-bold text-slate-900 tabular-nums whitespace-nowrap">
                    {ev.registration_count}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <button
                      type="button"
                      disabled={busyId === ev.id}
                      onClick={() => handleToggleEvent(ev)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        ev.registration_open
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      <span>{ev.registration_open ? 'Enabled' : 'Disabled'}</span>
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setAgeCatEvent(ev)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>Age Groups</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRulesEvent(ev);
                          setRuleDraft('');
                          setRuleEditIndex(null);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <ListOrdered className="w-3.5 h-3.5" />
                        <span>Rules</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setQuestionsEvent(ev);
                          setQuestionForm({
                            question_key: '',
                            label: '',
                            field_type: 'text',
                            optionsText: '',
                            required: true,
                            sort_order: ev.questions.length + 1,
                            is_active: true,
                          });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>Questions</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onExportEventExcel(ev)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        <span>Excel</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingEvent({
                            id: ev.id,
                            name: ev.name,
                            subtitle: ev.subtitle,
                            event_date: ev.event_date,
                            reporting_time: ev.reporting_time,
                            start_time: ev.start_time,
                            venue: ev.venue,
                            id_prefix: ev.id_prefix,
                            registration_open: ev.registration_open,
                          })
                        }
                        title="Edit Event Details"
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Edit Event Details Modal */}
      {editingEvent && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl my-0 sm:my-6 max-h-[92dvh] sm:max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-4 py-4 sm:px-6 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Edit Event Details
              </h3>
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] -mr-1.5 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Event Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editingEvent.name}
                    onChange={(e) =>
                      setEditingEvent((p) => (p ? { ...p, name: e.target.value } : null))
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-base sm:text-sm min-h-[44px] sm:min-h-0"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Subtitle / Description
                  </label>
                  <textarea
                    rows={2}
                    value={editingEvent.subtitle}
                    onChange={(e) =>
                      setEditingEvent((p) =>
                        p ? { ...p, subtitle: e.target.value } : null
                      )
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-base sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Event Date
                  </label>
                  <select
                    value={editingEvent.event_date}
                    onChange={(e) =>
                      setEditingEvent((p) =>
                        p ? { ...p, event_date: e.target.value } : null
                      )
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-base sm:text-sm min-h-[44px] sm:min-h-0 bg-white"
                  >
                    <option value="2027-01-09">Day 1 – 9 January 2027</option>
                    <option value="2027-01-10">Day 2 – 10 January 2027</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ID Prefix
                  </label>
                  <input
                    type="text"
                    required
                    value={editingEvent.id_prefix}
                    onChange={(e) =>
                      setEditingEvent((p) =>
                        p ? { ...p, id_prefix: e.target.value.toUpperCase() } : null
                      )
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-base sm:text-sm min-h-[44px] sm:min-h-0 font-mono uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Reporting Time (HH:MM:SS)
                  </label>
                  <input
                    type="text"
                    value={editingEvent.reporting_time}
                    onChange={(e) =>
                      setEditingEvent((p) =>
                        p ? { ...p, reporting_time: e.target.value } : null
                      )
                    }
                    placeholder="10:00:00"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-base sm:text-sm min-h-[44px] sm:min-h-0"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Start Time (HH:MM:SS)
                  </label>
                  <input
                    type="text"
                    value={editingEvent.start_time}
                    onChange={(e) =>
                      setEditingEvent((p) =>
                        p ? { ...p, start_time: e.target.value } : null
                      )
                    }
                    placeholder="10:15:00"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-base sm:text-sm min-h-[44px] sm:min-h-0"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Venue
                  </label>
                  <input
                    type="text"
                    value={editingEvent.venue}
                    onChange={(e) =>
                      setEditingEvent((p) => (p ? { ...p, venue: e.target.value } : null))
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-base sm:text-sm min-h-[44px] sm:min-h-0"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingEvent(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={eventSaving}
                  className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                >
                  {eventSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Rules & Guidelines Manager Modal */}
      {activeRulesEvent && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl my-0 sm:my-6 max-h-[92dvh] sm:max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-4 py-4 sm:px-6 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <span className="font-mono text-xs text-slate-500">
                  {activeRulesEvent.id_prefix}
                </span>
                <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">
                  Event Rules & Guidelines · {activeRulesEvent.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRulesEvent(null);
                  setRuleDraft('');
                  setRuleEditIndex(null);
                }}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] -mr-1.5 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-5">
              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center justify-between gap-3"
                >
                  <span>{error}</span>
                  <button
                    type="button"
                    onClick={() => setError(null)}
                    className="font-semibold underline cursor-pointer shrink-0"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-700">
                    Configured Rules ({activeRulesEvent.rules.length})
                  </h4>
                  <span className="text-[11px] text-slate-500">
                    Displayed in this exact order before registration
                  </span>
                </div>

                {activeRulesEvent.rules.length === 0 ? (
                  <p className="text-sm text-slate-500 italic p-4 rounded-2xl border border-slate-200 bg-slate-50">
                    No rules configured yet for {activeRulesEvent.name}. Public visitors currently see: &ldquo;Event rules will be announced soon.&rdquo;
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-2xl">
                    {activeRulesEvent.rules.map((ruleText, idx) => (
                      <div
                        key={`${activeRulesEvent.id}-admin-rule-${idx}`}
                        className="p-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                      >
                        <div className="flex items-start gap-2.5 flex-1 min-w-0">
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-slate-100 text-xs font-bold text-slate-800 shrink-0 mt-0.5 tabular-nums">
                            {idx + 1}
                          </span>
                          <div className="text-sm text-slate-800 whitespace-pre-line break-words leading-relaxed">
                            {ruleText}
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={rulesSaving || idx === 0}
                            onClick={() => handleMoveRule(idx, -1)}
                            title="Move rule up"
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={rulesSaving || idx === activeRulesEvent.rules.length - 1}
                            onClick={() => handleMoveRule(idx, 1)}
                            title="Move rule down"
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={rulesSaving}
                            onClick={() => {
                              setRuleEditIndex(idx);
                              setRuleDraft(ruleText);
                            }}
                            title="Edit rule"
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={rulesSaving}
                            onClick={() => handleDeleteRule(idx)}
                            title="Delete rule"
                            className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 disabled:opacity-40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <form
                onSubmit={handleSubmitRule}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
              >
                <h4 className="text-xs font-bold text-slate-900">
                  {ruleEditIndex !== null
                    ? `Edit Rule #${ruleEditIndex + 1}`
                    : 'Add New Rule'}
                </h4>
                <textarea
                  rows={3}
                  required
                  value={ruleDraft}
                  onChange={(e) => setRuleDraft(e.target.value)}
                  placeholder="Enter rule or guideline text (line breaks and paragraphs are preserved)..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                <div className="flex items-center justify-end gap-2">
                  {ruleEditIndex !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        setRuleEditIndex(null);
                        setRuleDraft('');
                      }}
                      className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      Cancel Edit
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={rulesSaving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>
                      {rulesSaving
                        ? 'Saving...'
                        : ruleEditIndex !== null
                          ? 'Update Rule'
                          : 'Add Rule'}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Age Categories Modal */}
      {activeAgeEvent && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-xl w-full border border-slate-200 shadow-2xl my-0 sm:my-6 max-h-[92dvh] sm:max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-4 py-4 sm:px-6 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">
                Age Categories · {activeAgeEvent.name}
              </h3>
              <button
                type="button"
                onClick={() => setAgeCatEvent(null)}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] -mr-1.5 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-5">
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-2xl">
                {activeAgeEvent.age_categories.map((cat: EventAgeCategory) => (
                  <div
                    key={cat.id}
                    className="p-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {cat.category_name}{' '}
                        <span className="font-mono text-xs text-slate-500">
                          ({cat.category_code})
                        </span>
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        DOB: {formatReadableDate(cat.dob_start)} –{' '}
                        {formatReadableDate(cat.dob_end)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setAgeCatForm({
                            id: cat.id,
                            category_code: cat.category_code,
                            category_name: cat.category_name,
                            dob_start: cat.dob_start,
                            dob_end: cat.dob_end,
                          })
                        }
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAgeCategory(cat.id)}
                        className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleSaveAgeCategory}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
              >
                <h4 className="text-xs font-bold text-slate-900">
                  {ageCatForm.id ? 'Edit Age Category' : 'Add Age Category'}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Code (e.g. JUNIOR)
                    </label>
                    <input
                      type="text"
                      required
                      value={ageCatForm.category_code}
                      onChange={(e) =>
                        setAgeCatForm((p) => ({
                          ...p,
                          category_code: e.target.value.toUpperCase(),
                        }))
                      }
                      className="w-full min-w-0 px-3 py-2 rounded-xl border border-slate-300 bg-white text-base sm:text-sm min-h-[44px] sm:min-h-0 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Label (e.g. 8–10 Years)
                    </label>
                    <input
                      type="text"
                      required
                      value={ageCatForm.category_name}
                      onChange={(e) =>
                        setAgeCatForm((p) => ({
                          ...p,
                          category_name: e.target.value,
                        }))
                      }
                      className="w-full min-w-0 px-3 py-2 rounded-xl border border-slate-300 bg-white text-base sm:text-sm min-h-[44px] sm:min-h-0"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      DOB Start
                    </label>
                    <input
                      type="date"
                      required
                      value={ageCatForm.dob_start}
                      onChange={(e) =>
                        setAgeCatForm((p) => ({ ...p, dob_start: e.target.value }))
                      }
                      className="w-full min-w-0 appearance-none px-3 py-2 rounded-xl border border-slate-300 bg-white text-base sm:text-sm min-h-[44px] sm:min-h-0"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      DOB End
                    </label>
                    <input
                      type="date"
                      required
                      value={ageCatForm.dob_end}
                      onChange={(e) =>
                        setAgeCatForm((p) => ({ ...p, dob_end: e.target.value }))
                      }
                      className="w-full min-w-0 appearance-none px-3 py-2 rounded-xl border border-slate-300 bg-white text-base sm:text-sm min-h-[44px] sm:min-h-0"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  {ageCatForm.id && (
                    <button
                      type="button"
                      onClick={() =>
                        setAgeCatForm({
                          category_code: '',
                          category_name: '',
                          dob_start: '',
                          dob_end: '',
                        })
                      }
                      className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={ageCatSaving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{ageCatSaving ? 'Saving...' : 'Save Age Category'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Manage Event-Specific Questions Modal */}
      {activeQuestionsEvent && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl my-0 sm:my-6 max-h-[92dvh] sm:max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-4 py-4 sm:px-6 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <span className="font-mono text-xs text-slate-500">
                  {activeQuestionsEvent.id_prefix}
                </span>
                <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">
                  Questions for {activeQuestionsEvent.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQuestionsEvent(null)}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] -mr-1.5 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-6">
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold text-slate-700">
                  Configured Questions ({activeQuestionsEvent.questions.length})
                </h4>
                {activeQuestionsEvent.questions.length === 0 ? (
                  <p className="text-sm text-slate-500 italic">
                    No custom questions added for this event yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-2xl">
                    {activeQuestionsEvent.questions.map((q: EventQuestion) => (
                      <div
                        key={q.id}
                        className="p-3.5 flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {q.label}
                            {q.required && <span className="text-rose-600 ml-1">*</span>}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Key: <span className="font-mono">{q.question_key}</span> · Type:{' '}
                            {q.field_type}
                            {!q.is_active ? ' · Hidden' : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setQuestionForm({
                                id: q.id,
                                question_key: q.question_key,
                                label: q.label,
                                field_type: q.field_type,
                                optionsText: Array.isArray(q.options)
                                  ? q.options.join(', ')
                                  : '',
                                required: q.required,
                                sort_order: q.sort_order,
                                is_active: q.is_active,
                              })
                            }
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuestion(q.id)}
                            className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <form
                onSubmit={handleSaveQuestion}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
              >
                <h4 className="text-xs font-bold text-slate-900">
                  {questionForm.id ? 'Edit Question' : 'Add New Question'}
                </h4>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Question Label
                  </label>
                  <input
                    type="text"
                    required
                    value={questionForm.label}
                    onChange={(e) =>
                      setQuestionForm((p) => ({ ...p, label: e.target.value }))
                    }
                    placeholder="Enter question text for parents"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-base sm:text-sm min-h-[44px] sm:min-h-0"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Field Type
                    </label>
                    <select
                      value={questionForm.field_type}
                      onChange={(e) =>
                        setQuestionForm((p) => ({
                          ...p,
                          field_type: e.target.value as QuestionFieldType,
                        }))
                      }
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-base sm:text-sm min-h-[44px] sm:min-h-0"
                    >
                      <option value="text">Short Text</option>
                      <option value="textarea">Long Text</option>
                      <option value="select">Dropdown Select</option>
                      <option value="number">Number</option>
                      <option value="checkbox">Checkbox Confirmation</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Sort Order
                    </label>
                    <input
                      type="number"
                      value={questionForm.sort_order}
                      onChange={(e) =>
                        setQuestionForm((p) => ({
                          ...p,
                          sort_order: Number(e.target.value),
                        }))
                      }
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-base sm:text-sm min-h-[44px] sm:min-h-0"
                    />
                  </div>
                </div>

                {questionForm.field_type === 'select' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Dropdown Options (comma-separated)
                    </label>
                    <input
                      type="text"
                      required
                      value={questionForm.optionsText}
                      onChange={(e) =>
                        setQuestionForm((p) => ({
                          ...p,
                          optionsText: e.target.value,
                        }))
                      }
                      placeholder="Option A, Option B, Option C"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-base sm:text-sm min-h-[44px] sm:min-h-0"
                    />
                  </div>
                )}

                <div className="flex items-center gap-6">
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={questionForm.required}
                      onChange={(e) =>
                        setQuestionForm((p) => ({ ...p, required: e.target.checked }))
                      }
                      className="rounded border-slate-300"
                    />
                    <span>Required</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={questionForm.is_active}
                      onChange={(e) =>
                        setQuestionForm((p) => ({ ...p, is_active: e.target.checked }))
                      }
                      className="rounded border-slate-300"
                    />
                    <span>Active</span>
                  </label>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  {questionForm.id && (
                    <button
                      type="button"
                      onClick={() =>
                        setQuestionForm({
                          question_key: '',
                          label: '',
                          field_type: 'text',
                          optionsText: '',
                          required: true,
                          sort_order: activeQuestionsEvent.questions.length + 1,
                          is_active: true,
                        })
                      }
                      className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      Cancel Edit
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={questionSaving}
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                  >
                    {questionSaving
                      ? 'Saving...'
                      : questionForm.id
                        ? 'Update Question'
                        : 'Add Question'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
