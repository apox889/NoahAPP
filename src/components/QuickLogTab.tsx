'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Baby,
  CheckCircle2,
  Clock,
  Droplets,
  Milk,
  Moon,
  RotateCcw,
  Sun,
  Trash2,
  Utensils,
} from 'lucide-react';
import {
  CATNAP_THRESHOLD_MINUTES,
  computeNapDurationMinutes,
  formatDiaperDetail,
  formatDurationMinutes,
  formatFeedDetail,
  formatTimeShort,
  isSameLocalDay,
} from '@/lib/sleep-engine';
import type { BabyLog, LogAction, LogCategory } from '@/types/babysync';

interface QuickLogTabProps {
  logs: BabyLog[];
  onAddLog: (input: {
    category: LogCategory;
    action: LogAction;
    loggedAtIso?: string;
    amountMl?: number | null;
    notes?: string | null;
  }) => Promise<BabyLog>;
  onDeleteLog: (id: string) => Promise<void>;
}

const MILK_PRESETS = [60, 90, 120, 150];

function getTimeInputString(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function QuickLogTab({ logs, onAddLog, onDeleteLog }: QuickLogTabProps) {
  const [offsetMinutes, setOffsetMinutes] = useState<number>(0);
  const [customTimeStr, setCustomTimeStr] = useState<string | null>(null);
  const [showTimeEditor, setShowTimeEditor] = useState(false);

  const [showExpressedPicker, setShowExpressedPicker] = useState(false);
  const [showCustomMl, setShowCustomMl] = useState(false);
  const [customMlInput, setCustomMlInput] = useState('');

  const [showSolidInput, setShowSolidInput] = useState(false);
  const [solidNote, setSolidNote] = useState('');

  const [feedback, setFeedback] = useState<string | null>(null);
  const [oldestFirst, setOldestFirst] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 15000);
    return () => window.clearInterval(id);
  }, []);

  const computeEffectiveDate = (referenceMs: number): Date => {
    if (customTimeStr) {
      const [h, m] = customTimeStr.split(':').map(Number);
      if (!Number.isNaN(h) && !Number.isNaN(m)) {
        const d = new Date(referenceMs);
        d.setHours(h, m, 0, 0);
        return d;
      }
    }
    return new Date(referenceMs + offsetMinutes * 60000);
  };

  const resetTimeAdjust = () => {
    setOffsetMinutes(0);
    setCustomTimeStr(null);
    setShowTimeEditor(false);
  };

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const handleLog = async (
    category: LogCategory,
    action: LogAction,
    options?: { amountMl?: number | null; notes?: string | null }
  ) => {
    const now = Date.now();
    setNowMs(now);
    const effectiveIso = computeEffectiveDate(now).toISOString();
    const created = await onAddLog({
      category,
      action,
      loggedAtIso: effectiveIso,
      amountMl: options?.amountMl ?? null,
      notes: options?.notes ?? null,
    });

    resetTimeAdjust();
    setShowExpressedPicker(false);
    setShowCustomMl(false);
    setCustomMlInput('');
    setShowSolidInput(false);
    setSolidNote('');

    if (action === 'sleep_end') {
      if (created.duration_minutes !== null) {
        const isCatnap = created.duration_minutes < CATNAP_THRESHOLD_MINUTES;
        showToast(
          `Nap ended: ${formatDurationMinutes(created.duration_minutes)}${
            isCatnap ? ' (catnap — next wake window 1h 45m)' : ''
          }`
        );
      } else {
        showToast(`Logged Baby Awake at ${formatTimeShort(created.logged_at)}`);
      }
    } else if (action === 'sleep_start') {
      showToast(`Baby Asleep logged (${formatTimeShort(created.logged_at)})`);
    } else if (category === 'feed') {
      showToast(`Logged ${formatFeedDetail(created)}`);
    } else if (category === 'diaper') {
      showToast(`Logged Diaper: ${formatDiaperDetail(created)}`);
    }
  };

  const handleCustomMlSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const ml = Number.parseInt(customMlInput, 10);
    if (Number.isNaN(ml) || ml <= 0) return;
    await handleLog('feed', 'expressed', { amountMl: ml });
  };

  const handleSolidSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await handleLog('feed', 'solid', { notes: solidNote.trim() || null });
  };

  const latestSleep = logs.find((l) => l.category === 'sleep') ?? null;
  const isCurrentlyAsleep = latestSleep?.action === 'sleep_start';

  const todayLogs = useMemo(() => {
    const filtered = logs.filter((l) => isSameLocalDay(l.logged_at));
    return oldestFirst
      ? [...filtered].sort(
          (a, b) => new Date(a.logged_at).getTime() - new Date(b.logged_at).getTime()
        )
      : filtered;
  }, [logs, oldestFirst]);

  const effectivePreview = computeEffectiveDate(nowMs);
  const isTimeAdjusted = offsetMinutes !== 0 || customTimeStr !== null;

  return (
    <div className="space-y-4">
      {/* Quick Time-Adjust Bar */}
      <div className="surface-card border rounded-2xl p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setNowMs(Date.now());
                setCustomTimeStr(null);
                setShowTimeEditor(false);
                setOffsetMinutes((prev) => (prev === -5 ? 0 : -5));
              }}
              className={`h-8 px-3 rounded-xl text-xs font-semibold border transition-all active:scale-95 ${
                offsetMinutes === -5 && !customTimeStr
                  ? 'bg-indigo-500/25 text-indigo-200 border-indigo-400/40'
                  : 'surface-card-soft text-secondary hover:text-primary'
              }`}
            >
              -5m
            </button>
            <button
              type="button"
              onClick={() => {
                setNowMs(Date.now());
                setCustomTimeStr(null);
                setShowTimeEditor(false);
                setOffsetMinutes((prev) => (prev === -15 ? 0 : -15));
              }}
              className={`h-8 px-3 rounded-xl text-xs font-semibold border transition-all active:scale-95 ${
                offsetMinutes === -15 && !customTimeStr
                  ? 'bg-indigo-500/25 text-indigo-200 border-indigo-400/40'
                  : 'surface-card-soft text-secondary hover:text-primary'
              }`}
            >
              -15m
            </button>
            <button
              type="button"
              onClick={() => {
                const now = Date.now();
                setNowMs(now);
                setShowTimeEditor((prev) => !prev);
                if (!customTimeStr) {
                  setCustomTimeStr(getTimeInputString(computeEffectiveDate(now)));
                }
              }}
              className={`h-8 px-3 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-all active:scale-95 ${
                showTimeEditor || customTimeStr
                  ? 'bg-indigo-500/25 text-indigo-200 border-indigo-400/40'
                  : 'surface-card-soft text-secondary hover:text-primary'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              Edit Time
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`text-xs font-medium ${
                isTimeAdjusted ? 'text-indigo-300' : 'text-muted'
              }`}
            >
              {isTimeAdjusted
                ? formatTimeShort(effectivePreview)
                : 'Logging Now'}
            </span>
            {isTimeAdjusted && (
              <button
                type="button"
                onClick={resetTimeAdjust}
                aria-label="Reset to current time"
                className="w-7 h-7 rounded-lg surface-card-soft border flex items-center justify-center text-secondary hover:text-primary"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {showTimeEditor && (
          <div className="flex items-center gap-2 pt-1">
            <input
              type="time"
              value={customTimeStr ?? getTimeInputString(new Date())}
              onChange={(e) => {
                setOffsetMinutes(0);
                setCustomTimeStr(e.target.value || null);
              }}
              className="flex-1 h-10 px-3 rounded-xl surface-input border text-sm font-medium focus:outline-none focus:border-indigo-400"
            />
            <button
              type="button"
              onClick={() => setShowTimeEditor(false)}
              className="h-10 px-3.5 rounded-xl bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 text-xs font-semibold"
            >
              Set
            </button>
          </div>
        )}
      </div>

      {/* Action Feedback Toast */}
      {feedback && (
        <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/30 px-3 py-2 flex items-center gap-2 text-xs font-semibold text-emerald-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Sleep Section */}
      <div className="space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted px-1">
          Sleep
        </h2>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => void handleLog('sleep', 'sleep_start')}
            className={`min-h-[68px] rounded-2xl border p-3.5 flex items-center gap-3 text-left transition-all active:scale-[0.98] ${
              !isCurrentlyAsleep
                ? 'bg-indigo-500/18 border-indigo-400/40 text-indigo-100'
                : 'surface-card text-secondary opacity-85'
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center shrink-0">
              <Moon className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <div className="text-sm font-semibold text-primary">Baby Asleep</div>
              <div className="text-[11px] text-secondary">Start nap / night</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => void handleLog('sleep', 'sleep_end')}
            className={`min-h-[68px] rounded-2xl border p-3.5 flex items-center gap-3 text-left transition-all active:scale-[0.98] ${
              isCurrentlyAsleep
                ? 'bg-amber-500/18 border-amber-400/45 text-amber-100'
                : 'surface-card text-secondary opacity-85'
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center shrink-0">
              <Sun className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="text-sm font-semibold text-primary">Baby Awake</div>
              <div className="text-[11px] text-secondary">Calc nap duration</div>
            </div>
          </button>
        </div>
      </div>

      {/* Feeding Section */}
      <div className="space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted px-1">
          Feeding
        </h2>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => void handleLog('feed', 'breastfed')}
            className="min-h-[76px] rounded-2xl border border-emerald-400/30 bg-emerald-500/12 p-3 flex flex-col items-center justify-center gap-1.5 text-center active:scale-[0.97] transition-all"
          >
            <Baby className="w-5 h-5 text-emerald-300" />
            <span className="text-xs font-semibold text-primary leading-tight">
              Breastfed (Mom)
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowSolidInput(false);
              setShowExpressedPicker((prev) => !prev);
            }}
            className={`min-h-[76px] rounded-2xl border p-3 flex flex-col items-center justify-center gap-1.5 text-center active:scale-[0.97] transition-all ${
              showExpressedPicker
                ? 'border-teal-300/60 bg-teal-500/25'
                : 'border-teal-400/30 bg-teal-500/12'
            }`}
          >
            <Milk className="w-5 h-5 text-teal-300" />
            <span className="text-xs font-semibold text-primary leading-tight">
              Expressed Milk
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowExpressedPicker(false);
              setShowSolidInput((prev) => !prev);
            }}
            className={`min-h-[76px] rounded-2xl border p-3 flex flex-col items-center justify-center gap-1.5 text-center active:scale-[0.97] transition-all ${
              showSolidInput
                ? 'border-orange-300/60 bg-orange-500/25'
                : 'border-orange-400/30 bg-orange-500/12'
            }`}
          >
            <Utensils className="w-5 h-5 text-orange-300" />
            <span className="text-xs font-semibold text-primary leading-tight">
              Solid Food
            </span>
          </button>
        </div>

        {/* Expressed Milk Quick-Tap ml Pills */}
        {showExpressedPicker && (
          <div className="surface-card border border-teal-400/30 rounded-2xl p-3 space-y-2.5">
            <p className="text-xs font-medium text-teal-200">
              Tap expressed bottle amount:
            </p>
            <div className="flex flex-wrap gap-2">
              {MILK_PRESETS.map((ml) => (
                <button
                  key={ml}
                  type="button"
                  onClick={() =>
                    void handleLog('feed', 'expressed', { amountMl: ml })
                  }
                  className="flex-1 min-w-[64px] h-11 rounded-xl bg-teal-500/20 border border-teal-400/35 text-sm font-semibold text-teal-100 active:scale-95 transition-all"
                >
                  {ml}ml
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowCustomMl((prev) => !prev)}
                className="h-11 px-3.5 rounded-xl surface-card-soft border text-xs font-semibold text-secondary hover:text-primary active:scale-95 transition-all"
              >
                Custom
              </button>
            </div>

            {showCustomMl && (
              <form
                onSubmit={(e) => void handleCustomMlSubmit(e)}
                className="flex items-center gap-2 pt-1"
              >
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={500}
                  value={customMlInput}
                  onChange={(e) => setCustomMlInput(e.target.value)}
                  placeholder="Enter ml (e.g. 110)"
                  className="flex-1 h-10 px-3 rounded-xl surface-input border text-sm focus:outline-none focus:border-teal-400"
                />
                <button
                  type="submit"
                  className="h-10 px-4 rounded-xl bg-teal-500 text-slate-950 text-xs font-bold active:scale-95"
                >
                  Save
                </button>
              </form>
            )}
          </div>
        )}

        {/* Solid Food Quick Note Input */}
        {showSolidInput && (
          <form
            onSubmit={(e) => void handleSolidSubmit(e)}
            className="surface-card border border-orange-400/30 rounded-2xl p-3 flex items-center gap-2"
          >
            <input
              type="text"
              value={solidNote}
              onChange={(e) => setSolidNote(e.target.value)}
              placeholder="Food note (e.g. mashed avocado, oats)"
              className="flex-1 min-w-0 h-10 px-3 rounded-xl surface-input border text-sm focus:outline-none focus:border-orange-400"
            />
            <button
              type="submit"
              className="h-10 px-4 rounded-xl bg-orange-400 text-slate-950 text-xs font-bold shrink-0 active:scale-95"
            >
              Log Food
            </button>
          </form>
        )}
      </div>

      {/* Diaper Section */}
      <div className="space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted px-1">
          Diaper
        </h2>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => void handleLog('diaper', 'pee')}
            className="min-h-[60px] rounded-2xl border border-sky-400/30 bg-sky-500/12 p-3 flex flex-col items-center justify-center gap-1 active:scale-[0.97] transition-all"
          >
            <Droplets className="w-4 h-4 text-sky-300" />
            <span className="text-xs font-semibold text-primary">Peed</span>
          </button>

          <button
            type="button"
            onClick={() => void handleLog('diaper', 'poop')}
            className="min-h-[60px] rounded-2xl border border-amber-400/30 bg-amber-500/12 p-3 flex flex-col items-center justify-center gap-1 active:scale-[0.97] transition-all"
          >
            <Droplets className="w-4 h-4 text-amber-300" />
            <span className="text-xs font-semibold text-primary">Pooped</span>
          </button>

          <button
            type="button"
            onClick={() => void handleLog('diaper', 'both')}
            className="min-h-[60px] rounded-2xl border border-violet-400/30 bg-violet-500/12 p-3 flex flex-col items-center justify-center gap-1 active:scale-[0.97] transition-all"
          >
            <Droplets className="w-4 h-4 text-violet-300" />
            <span className="text-xs font-semibold text-primary leading-tight">
              Both (Pee + Poop)
            </span>
          </button>
        </div>
      </div>

      {/* Today's Chronological Timeline */}
      <div className="pt-2 space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
            Today&apos;s Timeline ({todayLogs.length})
          </h2>
          <button
            type="button"
            onClick={() => setOldestFirst((prev) => !prev)}
            className="text-[11px] font-medium text-indigo-300 hover:text-indigo-200"
          >
            {oldestFirst ? 'Oldest first' : 'Latest first'}
          </button>
        </div>

        {todayLogs.length === 0 ? (
          <div className="surface-card border rounded-2xl p-6 text-center text-sm text-secondary">
            No events logged yet today. Tap any button above to start!
          </div>
        ) : (
          <div className="surface-card border rounded-2xl divide-y divide-[var(--border-subtle)] overflow-hidden">
            {todayLogs.map((item) => {
              const duration =
                item.action === 'sleep_end'
                  ? computeNapDurationMinutes(logs, item)
                  : null;

              return (
                <div
                  key={item.id}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <TimelineIcon log={item} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-medium text-primary">
                          {describeLog(item, duration)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-secondary mt-0.5">
                        <span>{formatTimeShort(item.logged_at)}</span>
                        <span>•</span>
                        <span
                          className={
                            item.logged_by === 'Mom'
                              ? 'text-rose-300 font-medium'
                              : 'text-sky-300 font-medium'
                          }
                        >
                          {item.logged_by}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void onDeleteLog(item.id)}
                    aria-label="Delete or undo log"
                    title="Undo / Delete"
                    className="w-8 h-8 rounded-xl surface-card-soft border flex items-center justify-center text-muted hover:text-rose-400 active:scale-95 transition-all shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function TimelineIcon({ log }: { log: BabyLog }) {
  if (log.action === 'sleep_start') {
    return (
      <div className="w-8 h-8 rounded-xl bg-indigo-500/15 border border-indigo-400/25 flex items-center justify-center shrink-0">
        <Moon className="w-4 h-4 text-indigo-300" />
      </div>
    );
  }
  if (log.action === 'sleep_end') {
    return (
      <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-400/25 flex items-center justify-center shrink-0">
        <Sun className="w-4 h-4 text-amber-300" />
      </div>
    );
  }
  if (log.action === 'breastfed') {
    return (
      <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center shrink-0">
        <Baby className="w-4 h-4 text-emerald-300" />
      </div>
    );
  }
  if (log.action === 'expressed') {
    return (
      <div className="w-8 h-8 rounded-xl bg-teal-500/15 border border-teal-400/25 flex items-center justify-center shrink-0">
        <Milk className="w-4 h-4 text-teal-300" />
      </div>
    );
  }
  if (log.action === 'solid') {
    return (
      <div className="w-8 h-8 rounded-xl bg-orange-500/15 border border-orange-400/25 flex items-center justify-center shrink-0">
        <Utensils className="w-4 h-4 text-orange-300" />
      </div>
    );
  }
  return (
    <div className="w-8 h-8 rounded-xl bg-sky-500/15 border border-sky-400/25 flex items-center justify-center shrink-0">
      <Droplets className="w-4 h-4 text-sky-300" />
    </div>
  );
}

function describeLog(log: BabyLog, napDurationMinutes: number | null): string {
  if (log.action === 'sleep_start') return 'Baby Asleep';
  if (log.action === 'sleep_end') {
    if (napDurationMinutes !== null) {
      return `Baby Awake • Nap ${formatDurationMinutes(napDurationMinutes)}`;
    }
    return 'Baby Awake';
  }
  if (log.category === 'feed') return formatFeedDetail(log);
  if (log.category === 'diaper') return `Diaper: ${formatDiaperDetail(log)}`;
  return log.action;
}
