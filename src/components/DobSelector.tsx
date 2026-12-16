import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, Check, ChevronDown, Search, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  buildIsoDate,
  getDaysInMonth,
  getMonthNames,
  parseIsoDate,
} from '../utils/eligibility';

export interface DobSelectorProps {
  idPrefix: string;
  value: string;
  onChange: (isoDate: string) => void;
  label?: string;
  required?: boolean;
  showClearButton?: boolean;
  alwaysShowClearButton?: boolean;
  accent?: 'amber' | 'slate';
  minYear?: number;
  maxYear?: number;
}

interface DraftParts {
  day: string;
  month: string;
  year: string;
}

function parseValueToDraft(val: string): DraftParts {
  const parsed = parseIsoDate(val);
  if (!parsed) {
    return { day: '', month: '', year: '' };
  }
  return {
    day: String(parsed.day),
    month: String(parsed.month),
    year: String(parsed.year),
  };
}

export function DobSelector({
  idPrefix,
  value,
  onChange,
  label,
  required = false,
  showClearButton = true,
  alwaysShowClearButton = false,
  accent = 'amber',
  minYear = 1995,
  maxYear,
}: DobSelectorProps) {
  const { lang, t } = useLanguage();
  const currentCalendarYear = new Date().getFullYear();
  const resolvedMaxYear =
    typeof maxYear === 'number'
      ? Math.min(maxYear, currentCalendarYear)
      : currentCalendarYear;
  const resolvedMinYear = Math.min(minYear, resolvedMaxYear);

  const [draft, setDraft] = useState<DraftParts>(() => parseValueToDraft(value));
  const [wasInvalidated, setWasInvalidated] = useState(false);
  const lastEmittedRef = useRef<string>(value);

  // Searchable Year popover state
  const [yearOpen, setYearOpen] = useState(false);
  const [yearQuery, setYearQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [dropdownStyle, setDropdownStyle] = useState<{
    top: number;
    left: number;
    width: number;
    maxListHeight: number;
    placement: 'bottom' | 'top';
  } | null>(null);

  const yearTriggerRef = useRef<HTMLButtonElement | null>(null);
  const yearPanelRef = useRef<HTMLDivElement | null>(null);
  const yearSearchRef = useRef<HTMLInputElement | null>(null);
  const yearListRef = useRef<HTMLDivElement | null>(null);

  // Sync external `value` changes (e.g. pre-filled modal, or parent Clear DOB)
  useEffect(() => {
    if (value === lastEmittedRef.current) return;
    lastEmittedRef.current = value;
    setDraft(parseValueToDraft(value));
    setWasInvalidated(false);
  }, [value]);

  const monthNum = draft.month ? Number(draft.month) : null;
  const yearNum = draft.year ? Number(draft.year) : null;

  const daysInSelectedMonth = useMemo(
    () => getDaysInMonth(monthNum, yearNum),
    [monthNum, yearNum]
  );

  const dayOptions = useMemo(() => {
    const days: number[] = [];
    for (let d = 1; d <= daysInSelectedMonth; d += 1) {
      days.push(d);
    }
    return days;
  }, [daysInSelectedMonth]);

  const monthNames = useMemo(() => getMonthNames(lang), [lang]);

  // Years in descending order (recent years first, no future years)
  const allYears = useMemo(() => {
    const years: number[] = [];
    for (let y = resolvedMaxYear; y >= resolvedMinYear; y -= 1) {
      years.push(y);
    }
    return years;
  }, [resolvedMaxYear, resolvedMinYear]);

  const filteredYears = useMemo(() => {
    const q = yearQuery.trim();
    if (!q) return allYears;
    return allYears.filter((y) => String(y).includes(q));
  }, [allYears, yearQuery]);

  const emitDraftChange = useCallback(
    (next: DraftParts, invalidated = false) => {
      setDraft(next);
      setWasInvalidated(invalidated);

      if (next.year && next.month && next.day) {
        const iso = buildIsoDate(
          Number(next.year),
          Number(next.month),
          Number(next.day)
        );
        if (iso) {
          lastEmittedRef.current = iso;
          onChange(iso);
          return;
        }
      }
      lastEmittedRef.current = '';
      onChange('');
    },
    [onChange]
  );

  const handleDayChange = (nextDay: string) => {
    emitDraftChange({ ...draft, day: nextDay }, false);
  };

  const handleMonthChange = (nextMonth: string) => {
    const nextMonthNum = nextMonth ? Number(nextMonth) : null;
    const maxDays = getDaysInMonth(nextMonthNum, yearNum);
    const currentDayNum = draft.day ? Number(draft.day) : null;
    const dayBecameInvalid =
      currentDayNum !== null && currentDayNum > maxDays;

    emitDraftChange(
      {
        ...draft,
        month: nextMonth,
        day: dayBecameInvalid ? '' : draft.day,
      },
      dayBecameInvalid
    );
  };

  const handleYearSelect = useCallback(
    (nextYear: string) => {
      const nextYearNum = nextYear ? Number(nextYear) : null;
      const maxDays = getDaysInMonth(monthNum, nextYearNum);
      const currentDayNum = draft.day ? Number(draft.day) : null;
      const dayBecameInvalid =
        currentDayNum !== null && currentDayNum > maxDays;

      emitDraftChange(
        {
          ...draft,
          year: nextYear,
          day: dayBecameInvalid ? '' : draft.day,
        },
        dayBecameInvalid
      );
      setYearOpen(false);
      setYearQuery('');
    },
    [draft, emitDraftChange, monthNum]
  );

  const handleClear = () => {
    setYearOpen(false);
    setYearQuery('');
    emitDraftChange({ day: '', month: '', year: '' }, false);
  };

  const updatePopoverPosition = useCallback(() => {
    const trigger = yearTriggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const margin = 12;
    const panelWidth = Math.min(Math.max(rect.width, 196), viewportW - margin * 2);

    // Clamp horizontally so the popover never overflows narrow 320px–430px viewports
    let left = rect.right - panelWidth;
    if (left < margin) left = margin;
    if (left + panelWidth > viewportW - margin) {
      left = Math.max(margin, viewportW - margin - panelWidth);
    }

    const spaceBelow = viewportH - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const placement: 'bottom' | 'top' =
      spaceBelow < 220 && spaceAbove > spaceBelow ? 'top' : 'bottom';
    const availableSpace = placement === 'bottom' ? spaceBelow : spaceAbove;
    // Search header (~52px) + padding; clamp listbox height comfortably
    const maxListHeight = Math.max(140, Math.min(240, availableSpace - 60));

    setDropdownStyle({
      top: placement === 'bottom' ? rect.bottom + 6 : rect.top - 6,
      left,
      width: panelWidth,
      maxListHeight,
      placement,
    });
  }, []);

  useEffect(() => {
    if (!yearOpen) return;

    updatePopoverPosition();

    // Sync initial keyboard highlight to the selected year (or first item)
    const selectedIdx = filteredYears.findIndex(
      (y) => String(y) === draft.year
    );
    setHighlightedIndex(selectedIdx >= 0 ? selectedIdx : 0);

    // Auto-focus search input only on fine-pointer desktop devices so mobile
    // keyboards don't unexpectedly pop up before the user wants to type.
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: fine)').matches
    ) {
      window.setTimeout(() => {
        yearSearchRef.current?.focus();
      }, 15);
    }

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (
        yearTriggerRef.current?.contains(target) ||
        yearPanelRef.current?.contains(target)
      ) {
        return;
      }
      setYearOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setYearOpen(false);
        yearTriggerRef.current?.focus();
      }
    };

    const handleViewportChange = (e: Event) => {
      if (e.target && yearPanelRef.current?.contains(e.target as Node)) {
        return;
      }
      updatePopoverPosition();
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange, true);
    };
  }, [yearOpen, updatePopoverPosition]); // eslint-disable-line react-hooks/exhaustive-deps

  // Reset highlighted index when search query filters the list
  useEffect(() => {
    if (!yearOpen) return;
    setHighlightedIndex(0);
  }, [yearQuery, yearOpen]);

  // Keep highlighted option visible when navigating by keyboard
  useEffect(() => {
    if (!yearOpen || !yearListRef.current) return;
    const activeBtn = yearListRef.current.querySelector<HTMLElement>(
      `[data-year-idx="${highlightedIndex}"]`
    );
    activeBtn?.scrollIntoView({ block: 'nearest' });
  }, [highlightedIndex, yearOpen]);

  const handleYearKeyDown = (
    e: ReactKeyboardEvent<HTMLInputElement | HTMLButtonElement>
  ) => {
    if (!yearOpen) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setYearOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredYears.length === 0 ? 0 : Math.min(prev + 1, filteredYears.length - 1)
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setHighlightedIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setHighlightedIndex(Math.max(0, filteredYears.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = filteredYears[highlightedIndex];
      if (chosen !== undefined) {
        handleYearSelect(String(chosen));
        yearTriggerRef.current?.focus();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setYearOpen(false);
      yearTriggerRef.current?.focus();
    }
  };

  const hasAnyPart = Boolean(draft.day || draft.month || draft.year);
  const isComplete = Boolean(draft.day && draft.month && draft.year);
  const showIncompletePrompt = (hasAnyPart && !isComplete) || wasInvalidated;

  const focusClasses =
    accent === 'slate'
      ? 'focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900'
      : 'focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400';

  const dayId = `${idPrefix}-day`;
  const monthId = `${idPrefix}-month`;
  const yearId = `${idPrefix}-year`;
  const yearListboxId = `${idPrefix}-year-listbox`;

  return (
    <div className="space-y-2.5 min-w-0 w-full">
      {label && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="block text-xs sm:text-sm font-semibold text-slate-700">
            {label}{' '}
            {required && <span className="text-rose-600">*</span>}
          </span>
          {showClearButton && (alwaysShowClearButton || hasAnyPart) && (
            <button
              type="button"
              onClick={handleClear}
              disabled={!hasAnyPart}
              className={`inline-flex items-center gap-1.5 px-3 min-h-[36px] sm:min-h-[32px] rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                hasAnyPart
                  ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 cursor-pointer'
                  : 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
              }`}
            >
              <X className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.clearDob}</span>
            </button>
          )}
        </div>
      )}

      {/* Three evenly sized selectors in one row (350px+); clean 2+1 fallback on ultra-narrow 320px */}
      <div
        role="group"
        aria-label={label || t.childDobLabel}
        className="grid grid-cols-2 min-[350px]:grid-cols-3 gap-2 sm:gap-2.5 w-full min-w-0"
      >
        {/* Day Selector */}
        <div className="min-w-0">
          <label
            htmlFor={dayId}
            className="block text-[11px] font-semibold text-slate-600 mb-1"
          >
            {t.dobDayLabel}
          </label>
          <div className="relative">
            <select
              id={dayId}
              value={draft.day}
              onChange={(e) => handleDayChange(e.target.value)}
              aria-label={t.dobDayLabel}
              className={`w-full min-w-0 min-h-[44px] appearance-none pl-2.5 sm:pl-3 pr-7 py-2 rounded-xl border border-slate-300 bg-white text-base sm:text-sm font-medium tabular-nums cursor-pointer transition-colors ${
                draft.day ? 'text-slate-900' : 'text-slate-500'
              } ${focusClasses}`}
            >
              <option value="">{t.dobDayLabel}</option>
              {dayOptions.map((d) => (
                <option key={d} value={String(d)}>
                  {String(d).padStart(2, '0')}
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-4 h-4 text-slate-500 pointer-events-none absolute right-2 sm:right-2.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Month Selector */}
        <div className="min-w-0">
          <label
            htmlFor={monthId}
            className="block text-[11px] font-semibold text-slate-600 mb-1"
          >
            {t.dobMonthLabel}
          </label>
          <div className="relative">
            <select
              id={monthId}
              value={draft.month}
              onChange={(e) => handleMonthChange(e.target.value)}
              aria-label={t.dobMonthLabel}
              className={`w-full min-w-0 min-h-[44px] appearance-none pl-2.5 sm:pl-3 pr-7 py-2 rounded-xl border border-slate-300 bg-white text-base sm:text-sm font-medium cursor-pointer transition-colors ${
                draft.month ? 'text-slate-900' : 'text-slate-500'
              } ${focusClasses}`}
            >
              <option value="">{t.dobMonthLabel}</option>
              {monthNames.map((mName, index) => (
                <option key={index + 1} value={String(index + 1)}>
                  {mName}
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-4 h-4 text-slate-500 pointer-events-none absolute right-2 sm:right-2.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Searchable Year Selector (Descending Order, No Future Years) */}
        <div className="min-w-0 col-span-2 min-[350px]:col-span-1">
          <label
            htmlFor={yearId}
            className="block text-[11px] font-semibold text-slate-600 mb-1"
          >
            {t.dobYearLabel}
          </label>
          <div className="relative">
            <button
              ref={yearTriggerRef}
              id={yearId}
              type="button"
              role="combobox"
              aria-haspopup="listbox"
              aria-expanded={yearOpen}
              aria-controls={yearOpen ? yearListboxId : undefined}
              aria-label={t.dobYearLabel}
              onClick={() => setYearOpen((prev) => !prev)}
              onKeyDown={handleYearKeyDown}
              className={`w-full min-w-0 min-h-[44px] pl-2.5 sm:pl-3 pr-7 py-2 rounded-xl border bg-white text-left text-base sm:text-sm font-medium tabular-nums cursor-pointer transition-colors flex items-center ${
                yearOpen
                  ? accent === 'slate'
                    ? 'border-slate-900 ring-2 ring-slate-900'
                    : 'border-amber-400 ring-2 ring-amber-400'
                  : 'border-slate-300'
              } ${draft.year ? 'text-slate-900' : 'text-slate-500'} ${focusClasses}`}
            >
              <span className="truncate">{draft.year || t.dobYearLabel}</span>
            </button>
            <ChevronDown
              className={`w-4 h-4 text-slate-500 pointer-events-none absolute right-2 sm:right-2.5 top-1/2 -translate-y-1/2 transition-transform duration-150 ${
                yearOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {/* Clear DOB fallback button when no top label was rendered */}
      {!label && showClearButton && (alwaysShowClearButton || hasAnyPart) && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleClear}
            disabled={!hasAnyPart}
            className={`inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
              hasAnyPart
                ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer'
                : 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
            }`}
          >
            <X className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.clearDob}</span>
          </button>
        </div>
      )}

      {/* Incomplete / Invalid DOB Prompt */}
      {showIncompletePrompt && (
        <div
          role="status"
          aria-live="polite"
          className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
          <span>{t.dobValidPrompt}</span>
        </div>
      )}

      {/* Viewport-Safe Searchable Year Dropdown Portal */}
      {yearOpen &&
        dropdownStyle &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={yearPanelRef}
            style={{
              position: 'fixed',
              top: dropdownStyle.placement === 'bottom' ? dropdownStyle.top : undefined,
              bottom:
                dropdownStyle.placement === 'top'
                  ? window.innerHeight - dropdownStyle.top
                  : undefined,
              left: dropdownStyle.left,
              width: dropdownStyle.width,
            }}
            className="z-[120] rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden"
          >
            <div className="p-2 border-b border-slate-100 bg-slate-50/80">
              <div className="relative flex items-center">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  ref={yearSearchRef}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={yearQuery}
                  onChange={(e) =>
                    setYearQuery(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))
                  }
                  onKeyDown={handleYearKeyDown}
                  placeholder={t.dobSearchYearPlaceholder}
                  aria-label={t.dobSearchYearPlaceholder}
                  className="w-full min-h-[38px] pl-8 pr-7 py-1.5 rounded-lg border border-slate-300 bg-white text-base sm:text-xs font-medium tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400"
                />
                {yearQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setYearQuery('');
                      yearSearchRef.current?.focus();
                    }}
                    aria-label="Clear year filter"
                    className="absolute right-1.5 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            <div
              ref={yearListRef}
              id={yearListboxId}
              role="listbox"
              aria-label={t.dobYearLabel}
              style={{ maxHeight: dropdownStyle.maxListHeight }}
              className="overflow-y-auto overscroll-contain p-1.5 space-y-0.5"
            >
              {filteredYears.length === 0 ? (
                <div className="px-3 py-4 text-center text-xs text-slate-500">
                  {t.dobNoYearFound}
                </div>
              ) : (
                filteredYears.map((yr, idx) => {
                  const yrStr = String(yr);
                  const isSelected = draft.year === yrStr;
                  const isHighlighted = idx === highlightedIndex;
                  return (
                    <button
                      key={yr}
                      type="button"
                      role="option"
                      data-year-idx={idx}
                      aria-selected={isSelected}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onClick={() => {
                        handleYearSelect(yrStr);
                        yearTriggerRef.current?.focus();
                      }}
                      className={`w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-xl text-left text-base sm:text-sm font-medium tabular-nums flex items-center justify-between transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-slate-900 text-white font-semibold'
                          : isHighlighted
                            ? 'bg-amber-50 text-slate-900'
                            : 'text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <span>{yrStr}</span>
                      {isSelected && (
                        <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
