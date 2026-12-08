'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { BookOpen, CheckSquare, HeartPulse, Zap } from 'lucide-react';
import { HeaderBar } from '@/components/HeaderBar';
import { HealthTab } from '@/components/HealthTab';
import { LiveStatusCard } from '@/components/LiveStatusCard';
import {
  isPinUnlockedInStorage,
  lockPinInStorage,
  PinLockScreen,
} from '@/components/PinLockScreen';
import { QuickLogTab } from '@/components/QuickLogTab';
import { SleepGuideTab } from '@/components/SleepGuideTab';
import { SosBanner } from '@/components/SosBanner';
import { TasksTab } from '@/components/TasksTab';
import { useBabySync } from '@/hooks/useBabySync';
import type { ParentRole } from '@/types/babysync';

type ActiveTab = 'log' | 'tasks' | 'health' | 'guide';

const PARENT_STORAGE_KEY = 'babysync_parent_role_v1';
const THEME_STORAGE_KEY = 'babysync_theme_v1';

const emptySubscribe = () => () => {};

export function BabySyncApp() {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [unlocked, setUnlocked] = useState<boolean>(() =>
    typeof window !== 'undefined' ? isPinUnlockedInStorage() : false
  );
  const [activeParent, setActiveParent] = useState<ParentRole>(() => {
    if (typeof window === 'undefined') return 'Mom';
    const savedRole = window.localStorage.getItem(PARENT_STORAGE_KEY);
    return savedRole === 'Dad' ? 'Dad' : 'Mom';
  });
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window === 'undefined') return 'dark';
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'light'
      ? 'light'
      : 'dark';
  });
  const [activeTab, setActiveTab] = useState<ActiveTab>('log');

  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
  }, [theme]);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
  }, []);

  const sync = useBabySync(activeParent);

  const handleSelectParent = (role: ParentRole) => {
    setActiveParent(role);
    window.localStorage.setItem(PARENT_STORAGE_KEY, role);
  };

  const handleToggleTheme = () => {
    const next: 'dark' | 'light' = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
    document.documentElement.classList.toggle('light', next === 'light');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', next === 'dark' ? '#090D16' : '#F4F6FB');
    }
  };

  const handleLock = () => {
    lockPinInStorage();
    setUnlocked(false);
  };

  if (!mounted) {
    return (
      <div className="min-h-dvh surface-app flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-indigo-400/30 border-t-indigo-400 animate-spin" />
      </div>
    );
  }

  if (!unlocked) {
    return <PinLockScreen onUnlock={() => setUnlocked(true)} />;
  }

  const pendingTaskCount = sync.tasks.filter((t) => t.status === 'pending').length;

  return (
    <div className="min-h-dvh surface-app flex flex-col">
      {/* Sticky Top Chrome: Header + Pinned Urgent SOS Bar + Live Status */}
      <div className="sticky top-0 z-30 surface-app/95 backdrop-blur-md pb-2.5 border-b border-[var(--border-subtle)]/60">
        <HeaderBar
          activeParent={activeParent}
          onSelectParent={handleSelectParent}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onLock={handleLock}
          isOnline={sync.isOnline}
          isSyncing={sync.isSyncing}
          pendingSyncCount={sync.pendingSyncCount}
          realtimeConnected={sync.realtimeConnected}
          supabaseConfigured={sync.supabaseConfigured}
          onManualSync={() => {
            void sync.syncOfflineQueue().then(() => sync.fetchAllFromSupabase());
          }}
        />

        {sync.syncError && (
          <div className="px-3.5 pt-2">
            <div className="max-w-lg mx-auto rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-2 flex items-center justify-between gap-2 text-xs text-rose-200">
              <span className="truncate">Sync error: {sync.syncError}</span>
              <button
                type="button"
                onClick={() =>
                  void sync.syncOfflineQueue().then(() => sync.fetchAllFromSupabase())
                }
                className="px-2.5 py-1 rounded-lg bg-rose-500/25 border border-rose-400/40 font-semibold shrink-0"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        <SosBanner
          activeSos={sync.activeSos}
          activeParent={activeParent}
          onSendSos={sync.sendSos}
          onAcknowledgeSos={sync.acknowledgeSos}
          onClearSos={sync.clearSos}
        />

        <LiveStatusCard logs={sync.logs} />
      </div>

      {/* Main Scrollable Tab Content */}
      <main className="flex-1 w-full max-w-lg mx-auto px-3.5 pt-3.5 pb-28">
        {activeTab === 'log' && (
          <QuickLogTab
            logs={sync.logs}
            onAddLog={sync.addLog}
            onDeleteLog={sync.deleteLog}
          />
        )}

        {activeTab === 'tasks' && (
          <TasksTab
            tasks={sync.tasks}
            onAddTask={sync.addTask}
            onUpdateStatus={sync.updateTaskStatus}
            onDeleteTask={sync.deleteTask}
          />
        )}

        {activeTab === 'health' && (
          <HealthTab
            reminders={sync.reminders}
            onAddReminder={sync.addReminder}
            onToggleMedicineToday={sync.toggleMedicineGivenToday}
            onDeleteReminder={sync.deleteReminder}
          />
        )}

        {activeTab === 'guide' && (
          <SleepGuideTab
            checklist={sync.checklist}
            onToggleItem={sync.toggleChecklistItem}
          />
        )}
      </main>

      {/* Fixed Thumb-Friendly Bottom Navigation */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 inset-x-0 z-30 surface-app/95 backdrop-blur-md border-t border-[var(--border-subtle)] pb-safe"
      >
        <div className="max-w-lg mx-auto grid grid-cols-4 gap-1 px-2 pt-1.5">
          <NavButton
            active={activeTab === 'log'}
            onClick={() => setActiveTab('log')}
            icon={<Zap className="w-5 h-5" />}
            label="Quick Log"
          />
          <NavButton
            active={activeTab === 'tasks'}
            onClick={() => setActiveTab('tasks')}
            icon={<CheckSquare className="w-5 h-5" />}
            label="Tasks"
            badge={pendingTaskCount > 0 ? pendingTaskCount : undefined}
          />
          <NavButton
            active={activeTab === 'health'}
            onClick={() => setActiveTab('health')}
            icon={<HeartPulse className="w-5 h-5" />}
            label="Health"
          />
          <NavButton
            active={activeTab === 'guide'}
            onClick={() => setActiveTab('guide')}
            icon={<BookOpen className="w-5 h-5" />}
            label="Sleep Guide"
          />
        </div>
      </nav>
    </div>
  );
}

function NavButton({
  active,
  onClick,
  icon,
  label,
  badge,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  badge?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative h-14 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${
        active
          ? 'text-indigo-300 bg-indigo-500/12'
          : 'text-secondary hover:text-primary'
      }`}
    >
      <div className="relative">
        {icon}
        {badge !== undefined && (
          <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-indigo-500 text-white text-[10px] font-bold flex items-center justify-center">
            {badge > 99 ? '99+' : badge}
          </span>
        )}
      </div>
      <span className="text-[11px] font-semibold tracking-tight">{label}</span>
    </button>
  );
}
