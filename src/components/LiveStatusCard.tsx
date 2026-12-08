'use client';

import { useEffect, useState } from 'react';
import { Baby, Clock, Droplets, Milk, Moon, Sparkles, Sun } from 'lucide-react';
import { computeLiveSummary, formatTimeShort } from '@/lib/sleep-engine';
import type { BabyLog } from '@/types/babysync';

interface LiveStatusCardProps {
  logs: BabyLog[];
}

export function LiveStatusCard({ logs }: LiveStatusCardProps) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 15000);
    return () => window.clearInterval(id);
  }, []);

  const summary = computeLiveSummary(logs, nowMs);
  const { sleep, lastFeed, lastDiaper } = summary;

  const isAwakeApproaching = sleep.state === 'awake' && sleep.isApproachingNap;
  const isSleepingBridge = sleep.state === 'sleeping' && sleep.isCatnapBridgeWindow;

  return (
    <section aria-label="Live Baby Status" className="px-3.5 pt-2.5">
      <div className="max-w-lg mx-auto surface-card border rounded-2xl p-3.5 space-y-2.5 shadow-sm">
        {/* Sleep & Wake Window Tracker */}
        <div
          className={`rounded-xl border px-3 py-2.5 transition-colors ${
            isSleepingBridge
              ? 'border-indigo-400/50 bg-indigo-500/15 animate-soft-pulse'
              : isAwakeApproaching
              ? 'border-amber-400/50 bg-amber-500/12'
              : sleep.state === 'sleeping'
              ? 'border-indigo-400/25 bg-indigo-500/10'
              : 'border-[var(--border-subtle)] surface-card-soft'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {sleep.state === 'sleeping' ? (
                <Moon className="w-4 h-4 text-indigo-300 shrink-0" />
              ) : sleep.state === 'awake' ? (
                <Sun
                  className={`w-4 h-4 shrink-0 ${
                    isAwakeApproaching ? 'text-amber-300' : 'text-sky-300'
                  }`}
                />
              ) : (
                <Baby className="w-4 h-4 text-secondary shrink-0" />
              )}

              <span className="text-sm font-semibold text-primary truncate">
                {sleep.state === 'sleeping'
                  ? `Sleeping for ${sleep.elapsedLabel}`
                  : sleep.state === 'awake'
                  ? `Awake for ${sleep.elapsedLabel}`
                  : 'Log Sleep or Wake to start timer'}
              </span>
            </div>

            {sleep.state === 'awake' && sleep.nextNapTargetIso && (
              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                  isAwakeApproaching
                    ? 'bg-amber-500/20 text-amber-200 border border-amber-400/35'
                    : 'bg-sky-500/15 text-sky-300 border border-sky-400/25'
                }`}
              >
                <Clock className="w-3 h-3" />
                Nap {formatTimeShort(sleep.nextNapTargetIso)}
              </span>
            )}
          </div>

          {sleep.state === 'awake' && sleep.minutesUntilNap !== null && (
            <p
              className={`text-xs mt-1 ${
                isAwakeApproaching ? 'text-amber-200 font-medium' : 'text-secondary'
              }`}
            >
              {sleep.minutesUntilNap > 0
                ? `Next nap target in ${sleep.minutesUntilNap}m`
                : sleep.minutesUntilNap === 0
                ? 'Target nap time is right now'
                : `Past nap target by ${Math.abs(sleep.minutesUntilNap)}m`}
              {sleep.wasShortCatnap
                ? ` • Shortened 1h 45m window (after ${sleep.lastNapDurationMinutes}m catnap)`
                : ' • Standard 2h 15m wake window'}
            </p>
          )}

          {isSleepingBridge && (
            <div className="mt-2 rounded-lg bg-indigo-500/20 border border-indigo-400/35 px-2.5 py-1.5 flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-indigo-200 shrink-0 mt-0.5" />
              <p className="text-xs font-semibold text-indigo-100 leading-snug">
                Catnap Bridge Alert: Slip onto bed now to pat &amp; link next sleep cycle
              </p>
            </div>
          )}
        </div>

        {/* Last Fed & Last Diaper */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl surface-card-soft border px-2.5 py-2 min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-secondary">
              <Milk className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Last Fed</span>
            </div>
            {lastFeed ? (
              <p className="text-xs font-semibold text-primary mt-0.5 truncate">
                {lastFeed.elapsedLabel} • {lastFeed.detailLabel}
              </p>
            ) : (
              <p className="text-xs text-muted mt-0.5">No feed yet</p>
            )}
          </div>

          <div className="rounded-xl surface-card-soft border px-2.5 py-2 min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-secondary">
              <Droplets className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>Last Diaper</span>
            </div>
            {lastDiaper ? (
              <p className="text-xs font-semibold text-primary mt-0.5 truncate">
                {lastDiaper.elapsedLabel} • {lastDiaper.detailLabel}
              </p>
            ) : (
              <p className="text-xs text-muted mt-0.5">No diaper yet</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
