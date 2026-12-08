'use client';

import { BookOpen, Check, Clock, MoonStar, Sparkles } from 'lucide-react';
import {
  CATNAP_BRIDGE_STEPS,
  SAMPLE_6M_SCHEDULE,
  SLEEP_TRANSITION_PHASES,
} from '@/lib/sleep-guide-data';
import type { ChecklistProgress } from '@/types/babysync';

interface SleepGuideTabProps {
  checklist: ChecklistProgress[];
  onToggleItem: (itemId: string) => Promise<void>;
}

export function SleepGuideTab({ checklist, onToggleItem }: SleepGuideTabProps) {
  const progressMap = new Map(checklist.map((c) => [c.id, c]));
  const totalItems = SLEEP_TRANSITION_PHASES.reduce(
    (sum, phase) => sum + phase.items.length,
    0
  );
  const completedCount = SLEEP_TRANSITION_PHASES.reduce(
    (sum, phase) =>
      sum + phase.items.filter((i) => progressMap.get(i.id)?.completed).length,
    0
  );
  const percent = totalItems > 0 ? Math.round((completedCount / totalItems) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* 10-Day Transition Header & Progress */}
      <section className="surface-card border rounded-2xl p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center shrink-0">
              <MoonStar className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-primary">
                6-Month Bed-Sharing Playbook
              </h2>
              <p className="text-xs text-secondary">
                Interactive 10-day transition synced between Mom &amp; Dad
              </p>
            </div>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 shrink-0">
            {completedCount}/{totalItems}
          </span>
        </div>

        <div className="h-2 rounded-full surface-card-soft overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-indigo-400 to-emerald-400 transition-all duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>
      </section>

      {/* Interactive 10-Day Transition Checklist */}
      <section className="space-y-3">
        {SLEEP_TRANSITION_PHASES.map((phase) => (
          <div
            key={phase.id}
            className="surface-card border rounded-2xl p-3.5 space-y-2.5"
          >
            <div>
              <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-400/25">
                {phase.phaseLabel}
              </span>
              <h3 className="text-sm font-semibold text-primary mt-1.5">
                {phase.title}
              </h3>
              <p className="text-xs text-secondary">{phase.subtitle}</p>
            </div>

            <div className="space-y-2 pt-1">
              {phase.items.map((item) => {
                const record = progressMap.get(item.id);
                const checked = Boolean(record?.completed);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void onToggleItem(item.id)}
                    className={`w-full rounded-xl border p-2.5 flex items-start gap-3 text-left transition-all active:scale-[0.99] ${
                      checked
                        ? 'border-emerald-400/35 bg-emerald-500/10'
                        : 'surface-card-soft border-[var(--border-subtle)]'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-all ${
                        checked
                          ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                          : 'border-slate-500/70'
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-semibold leading-snug ${
                          checked ? 'line-through text-secondary' : 'text-primary'
                        }`}
                      >
                        {item.label}
                      </p>
                      <p className="text-[11px] text-secondary mt-0.5 leading-snug">
                        {item.detail}
                      </p>
                      {checked && record?.updated_by && (
                        <p className="text-[10px] text-emerald-300 mt-1 font-medium">
                          Checked by {record.updated_by}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      {/* Quick Reference Card 1: How to Bridge 20-Min Catnaps */}
      <section className="surface-card border border-indigo-400/30 rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-indigo-300 shrink-0" />
          <h3 className="text-sm font-semibold text-primary">
            How to Bridge 20-Min Catnaps on the Bed
          </h3>
        </div>
        <ol className="space-y-2">
          {CATNAP_BRIDGE_STEPS.map((step, idx) => (
            <li key={idx} className="flex items-start gap-2.5 text-xs text-secondary leading-relaxed">
              <span className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* Quick Reference Card 2: Sample 6-Month Eat-Play-Sleep Rhythm */}
      <section className="surface-card border rounded-2xl p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-sky-300 shrink-0" />
            <h3 className="text-sm font-semibold text-primary">
              Sample 6-Month Eat–Play–Sleep Rhythm
            </h3>
          </div>
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-200 border border-sky-400/25">
            <Clock className="w-2.5 h-2.5" />
            3-Nap Day
          </span>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] overflow-hidden divide-y divide-[var(--border-subtle)]">
          {SAMPLE_6M_SCHEDULE.map((row) => (
            <div
              key={row.time}
              className="px-3 py-2 flex items-start gap-3 surface-card-soft/60"
            >
              <span className="text-xs font-mono font-semibold text-indigo-300 w-16 shrink-0 pt-0.5">
                {row.time}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-primary">{row.block}</p>
                <p className="text-[11px] text-secondary">{row.note}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
