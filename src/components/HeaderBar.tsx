'use client';

import { Lock, Moon, MoonStar, RefreshCw, Sun, WifiOff } from 'lucide-react';
import type { ParentRole } from '@/types/babysync';

interface HeaderBarProps {
  activeParent: ParentRole;
  onSelectParent: (role: ParentRole) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onLock: () => void;
  isOnline: boolean;
  isSyncing: boolean;
  pendingSyncCount: number;
  realtimeConnected: boolean;
  supabaseConfigured: boolean;
  onManualSync: () => void;
}

export function HeaderBar({
  activeParent,
  onSelectParent,
  theme,
  onToggleTheme,
  onLock,
  isOnline,
  isSyncing,
  pendingSyncCount,
  realtimeConnected,
  supabaseConfigured,
  onManualSync,
}: HeaderBarProps) {
  return (
    <header className="pt-safe surface-app/95 backdrop-blur-md border-b border-[var(--border-subtle)] px-3.5 py-2.5">
      <div className="max-w-lg mx-auto flex items-center justify-between gap-2">
        {/* Brand + Sync Pill */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/15 border border-indigo-400/25 flex items-center justify-center shrink-0">
            <MoonStar className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-sm tracking-tight text-primary">
                BabySync
              </span>
              {!isOnline ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/25">
                  <WifiOff className="w-2.5 h-2.5" />
                  Offline{pendingSyncCount > 0 ? ` (${pendingSyncCount})` : ''}
                </span>
              ) : pendingSyncCount > 0 || isSyncing ? (
                <button
                  type="button"
                  onClick={onManualSync}
                  className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/25"
                >
                  <RefreshCw className={`w-2.5 h-2.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  Sync {pendingSyncCount > 0 ? pendingSyncCount : ''}
                </button>
              ) : !supabaseConfigured ? (
                <span
                  title="Add NEXT_PUBLIC_SUPABASE_URL & ANON_KEY in .env.local for multi-phone sync"
                  className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-slate-500/15 text-secondary border border-[var(--border-subtle)]"
                >
                  Local
                </span>
              ) : (
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-full border ${
                    realtimeConnected
                      ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                      : 'bg-slate-500/15 text-secondary border-[var(--border-subtle)]'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      realtimeConnected ? 'bg-emerald-400' : 'bg-slate-400'
                    }`}
                  />
                  Live
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right Controls: Who is using this phone + Theme + Lock */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div
            className="flex items-center p-0.5 rounded-xl surface-card border"
            role="group"
            aria-label="Who is using this phone?"
          >
            <button
              type="button"
              onClick={() => onSelectParent('Mom')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                activeParent === 'Mom'
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-400/30 shadow-sm'
                  : 'text-secondary hover:text-primary border border-transparent'
              }`}
            >
              Mom
            </button>
            <button
              type="button"
              onClick={() => onSelectParent('Dad')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                activeParent === 'Dad'
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-400/30 shadow-sm'
                  : 'text-secondary hover:text-primary border border-transparent'
              }`}
            >
              Dad
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to OLED dark mode'}
            className="w-8 h-8 rounded-xl surface-card border flex items-center justify-center text-secondary hover:text-primary active:scale-95 transition-all"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-300" />
            ) : (
              <Moon className="w-4 h-4 text-indigo-500" />
            )}
          </button>

          <button
            type="button"
            onClick={onLock}
            aria-label="Lock with PIN"
            className="w-8 h-8 rounded-xl surface-card border flex items-center justify-center text-secondary hover:text-primary active:scale-95 transition-all"
          >
            <Lock className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
