'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import {
  enqueueOfflineOp,
  flushOfflineQueue,
  loadOfflineQueue,
} from '@/lib/offline-queue';
import {
  findOpenSleepStart,
  getLocalDateKey,
  sortLogsDesc,
} from '@/lib/sleep-engine';
import type {
  BabyLog,
  ChecklistProgress,
  CoParentTask,
  EventType,
  HealthReminder,
  LogAction,
  LogCategory,
  OfflineTable,
  ParentRole,
  ReminderKind,
  SosAlert,
  TaskStatus,
} from '@/types/babysync';

const CACHE_KEY = 'babysync_data_cache_v1';

interface CachedState {
  logs: BabyLog[];
  tasks: CoParentTask[];
  reminders: HealthReminder[];
  sosAlerts: SosAlert[];
  checklist: ChecklistProgress[];
}

const DEFAULT_MEDICINE_SEED: HealthReminder = {
  id: '00000000-0000-4000-8000-000000000101',
  kind: 'medicine',
  title: 'Vitamin D3 Drops (400 IU)',
  event_type: 'daily_med',
  event_date: null,
  notes: '1 drop daily with morning feed',
  last_given_date: null,
  last_given_by: null,
  last_given_at: null,
  created_by: 'Mom',
  created_at: new Date().toISOString(),
};

function createUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function loadCache(): CachedState {
  if (typeof window === 'undefined') {
    return { logs: [], tasks: [], reminders: [], sosAlerts: [], checklist: [] };
  }
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) {
      return {
        logs: [],
        tasks: [],
        reminders: isSupabaseConfigured() ? [] : [DEFAULT_MEDICINE_SEED],
        sosAlerts: [],
        checklist: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<CachedState>;
    return {
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
      sosAlerts: Array.isArray(parsed.sosAlerts) ? parsed.sosAlerts : [],
      checklist: Array.isArray(parsed.checklist) ? parsed.checklist : [],
    };
  } catch {
    return { logs: [], tasks: [], reminders: [], sosAlerts: [], checklist: [] };
  }
}

function saveCache(state: CachedState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

function upsertById<T extends { id: string }>(list: T[], item: T): T[] {
  const exists = list.some((x) => x.id === item.id);
  if (exists) {
    return list.map((x) => (x.id === item.id ? item : x));
  }
  return [item, ...list];
}

export function useBabySync(activeParent: ParentRole) {
  const [initialCache] = useState<CachedState>(() => loadCache());
  const [logs, setLogs] = useState<BabyLog[]>(() => sortLogsDesc(initialCache.logs));
  const [tasks, setTasks] = useState<CoParentTask[]>(() => initialCache.tasks);
  const [reminders, setReminders] = useState<HealthReminder[]>(
    () => initialCache.reminders
  );
  const [sosAlerts, setSosAlerts] = useState<SosAlert[]>(() => initialCache.sosAlerts);
  const [checklist, setChecklist] = useState<ChecklistProgress[]>(
    () => initialCache.checklist
  );

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(() =>
    loadOfflineQueue().length
  );
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [realtimeConnected, setRealtimeConnected] = useState<boolean>(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const supabaseConfigured = isSupabaseConfigured();
  const logsRef = useRef<BabyLog[]>(logs);

  useEffect(() => {
    logsRef.current = logs;
  }, [logs]);

  // Persist local cache whenever state updates
  useEffect(() => {
    saveCache({ logs, tasks, reminders, sosAlerts, checklist });
  }, [logs, tasks, reminders, sosAlerts, checklist]);

  const fetchAllFromSupabase = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client) return;

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const [logsRes, tasksRes, remindersRes, sosRes, checklistRes] = await Promise.all([
      client
        .from('logs')
        .select('*')
        .gte('logged_at', sevenDaysAgo)
        .order('logged_at', { ascending: false })
        .limit(200),
      client
        .from('tasks')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(150),
      client
        .from('reminders')
        .select('*')
        .order('created_at', { ascending: true }),
      client
        .from('sos_alerts')
        .select('*')
        .eq('is_active', true)
        .order('posted_at', { ascending: false })
        .limit(5),
      client.from('checklist_progress').select('*'),
    ]);

    const firstError =
      logsRes.error ||
      tasksRes.error ||
      remindersRes.error ||
      sosRes.error ||
      checklistRes.error;

    if (firstError) {
      setSyncError(`${firstError.code ?? 'Sync'}: ${firstError.message}`);
    } else {
      setSyncError(null);
    }

    if (!logsRes.error && logsRes.data) {
      setLogs(sortLogsDesc(logsRes.data as BabyLog[]));
    }
    if (!tasksRes.error && tasksRes.data) {
      setTasks(tasksRes.data as CoParentTask[]);
    }
    if (!remindersRes.error && remindersRes.data) {
      setReminders(remindersRes.data as HealthReminder[]);
    }
    if (!sosRes.error && sosRes.data) {
      setSosAlerts(sosRes.data as SosAlert[]);
    }
    if (!checklistRes.error && checklistRes.data) {
      setChecklist(checklistRes.data as ChecklistProgress[]);
    }
  }, []);

  const syncOfflineQueue = useCallback(async () => {
    if (!getSupabaseClient()) return;
    const queue = loadOfflineQueue();
    if (queue.length === 0) {
      return;
    }
    setIsSyncing(true);
    try {
      const { flushed, remaining } = await flushOfflineQueue();
      setPendingSyncCount(remaining.length);
      if (flushed > 0) {
        await fetchAllFromSupabase();
      }
    } finally {
      setIsSyncing(false);
    }
  }, [fetchAllFromSupabase]);

  // Initial fetch + online/offline event listeners + Supabase Realtime
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      void syncOfflineQueue().then(() => fetchAllFromSupabase());
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const client = getSupabaseClient();
    if (!client) {
      return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      };
    }

    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      if (cancelled) return;
      await syncOfflineQueue();
      if (!cancelled) {
        await fetchAllFromSupabase();
      }
    })();

    const channel = client
      .channel('babysync-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'logs' },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as { id?: string }).id;
            if (oldId) {
              setLogs((prev) => prev.filter((item) => item.id !== oldId));
            }
          } else if (payload.new) {
            const record = payload.new as BabyLog;
            setLogs((prev) => sortLogsDesc(upsertById(prev, record)));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks' },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as { id?: string }).id;
            if (oldId) {
              setTasks((prev) => prev.filter((item) => item.id !== oldId));
            }
          } else if (payload.new) {
            const record = payload.new as CoParentTask;
            setTasks((prev) => upsertById(prev, record));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'reminders' },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as { id?: string }).id;
            if (oldId) {
              setReminders((prev) => prev.filter((item) => item.id !== oldId));
            }
          } else if (payload.new) {
            const record = payload.new as HealthReminder;
            setReminders((prev) => upsertById(prev, record));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'sos_alerts' },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as { id?: string }).id;
            if (oldId) {
              setSosAlerts((prev) => prev.filter((item) => item.id !== oldId));
            }
          } else if (payload.new) {
            const record = payload.new as SosAlert;
            setSosAlerts((prev) => {
              if (!record.is_active) {
                return prev.filter((item) => item.id !== record.id);
              }
              return upsertById(prev, record).sort(
                (a, b) =>
                  new Date(b.posted_at).getTime() - new Date(a.posted_at).getTime()
              );
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'checklist_progress' },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as { id?: string }).id;
            if (oldId) {
              setChecklist((prev) => prev.filter((item) => item.id !== oldId));
            }
          } else if (payload.new) {
            const record = payload.new as ChecklistProgress;
            setChecklist((prev) => upsertById(prev, record));
          }
        }
      )
      .subscribe((status) => {
        setRealtimeConnected(status === 'SUBSCRIBED');
      });

    // Re-sync whenever iOS Safari / Android PWA wakes up from lock screen or tab switch
    const handleWakeSync = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void syncOfflineQueue().then(() => fetchAllFromSupabase());
      }
    };
    const handleFocus = () => {
      if (navigator.onLine) {
        void syncOfflineQueue().then(() => fetchAllFromSupabase());
      }
    };
    document.addEventListener('visibilitychange', handleWakeSync);
    window.addEventListener('focus', handleFocus);

    // Periodic queue flush & mobile fallback poll every 15s when active
    const interval = window.setInterval(() => {
      if (!navigator.onLine) return;
      if (loadOfflineQueue().length > 0) {
        void syncOfflineQueue();
      } else if (document.visibilityState === 'visible') {
        void fetchAllFromSupabase();
      }
    }, 15000);

    return () => {
      cancelled = true;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleWakeSync);
      window.removeEventListener('focus', handleFocus);
      window.clearInterval(interval);
      void client.removeChannel(channel);
    };
  }, [fetchAllFromSupabase, syncOfflineQueue]);

  const persistOrQueue = useCallback(
    async (
      table: OfflineTable,
      type: 'upsert' | 'update' | 'delete',
      id: string,
      payload?: Record<string, unknown>
    ) => {
      const client = getSupabaseClient();
      if (!client) {
        return;
      }

      const online = typeof navigator === 'undefined' ? true : navigator.onLine;
      if (!online) {
        const nextQueue = enqueueOfflineOp({ table, type, id, payload });
        setPendingSyncCount(nextQueue.length);
        return;
      }

      try {
        let writeError: { code?: string; message: string } | null = null;
        if (type === 'upsert' && payload) {
          const { error } = await client
            .from(table)
            .upsert(payload, { onConflict: 'id' });
          writeError = error;
        } else if (type === 'update' && payload) {
          const { error } = await client.from(table).update(payload).eq('id', id);
          writeError = error;
        } else if (type === 'delete') {
          const { error } = await client.from(table).delete().eq('id', id);
          writeError = error;
        }
        if (writeError) {
          setSyncError(`${writeError.code ?? 'Sync'}: ${writeError.message}`);
          const nextQueue = enqueueOfflineOp({ table, type, id, payload });
          setPendingSyncCount(nextQueue.length);
        } else {
          setSyncError(null);
        }
      } catch {
        const nextQueue = enqueueOfflineOp({ table, type, id, payload });
        setPendingSyncCount(nextQueue.length);
      }
    },
    []
  );

  // --- Mutations ---

  const addLog = useCallback(
    async (input: {
      category: LogCategory;
      action: LogAction;
      loggedAtIso?: string;
      amountMl?: number | null;
      notes?: string | null;
    }): Promise<BabyLog> => {
      const loggedAt = input.loggedAtIso ?? new Date().toISOString();
      let durationMinutes: number | null = null;

      if (input.action === 'sleep_end') {
        const openStart = findOpenSleepStart(logsRef.current, loggedAt);
        if (openStart) {
          durationMinutes = Math.max(
            1,
            Math.round(
              (new Date(loggedAt).getTime() -
                new Date(openStart.logged_at).getTime()) /
                60000
            )
          );
        }
      }

      const record: BabyLog = {
        id: createUuid(),
        category: input.category,
        action: input.action,
        logged_by: activeParent,
        logged_at: loggedAt,
        amount_ml: input.amountMl ?? null,
        duration_minutes: durationMinutes,
        notes: input.notes?.trim() ? input.notes.trim() : null,
        created_at: new Date().toISOString(),
      };

      setLogs((prev) => sortLogsDesc(upsertById(prev, record)));
      await persistOrQueue(
        'logs',
        'upsert',
        record.id,
        record as unknown as Record<string, unknown>
      );
      return record;
    },
    [activeParent, persistOrQueue]
  );

  const deleteLog = useCallback(
    async (id: string) => {
      setLogs((prev) => prev.filter((item) => item.id !== id));
      await persistOrQueue('logs', 'delete', id);
    },
    [persistOrQueue]
  );

  const addTask = useCallback(
    async (title: string) => {
      const clean = title.trim();
      if (!clean) return;
      const now = new Date().toISOString();
      const record: CoParentTask = {
        id: createUuid(),
        title: clean,
        status: 'pending',
        added_by: activeParent,
        completed_by: null,
        completed_at: null,
        created_at: now,
        updated_at: now,
      };
      setTasks((prev) => upsertById(prev, record));
      await persistOrQueue(
        'tasks',
        'upsert',
        record.id,
        record as unknown as Record<string, unknown>
      );
    },
    [activeParent, persistOrQueue]
  );

  const updateTaskStatus = useCallback(
    async (id: string, status: TaskStatus) => {
      const now = new Date().toISOString();
      const patch =
        status === 'done'
          ? {
              status,
              completed_by: activeParent,
              completed_at: now,
              updated_at: now,
            }
          : {
              status,
              completed_by: null,
              completed_at: null,
              updated_at: now,
            };

      setTasks((prev) =>
        prev.map((task) => (task.id === id ? { ...task, ...patch } : task))
      );
      await persistOrQueue('tasks', 'update', id, patch);
    },
    [activeParent, persistOrQueue]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      setTasks((prev) => prev.filter((t) => t.id !== id));
      await persistOrQueue('tasks', 'delete', id);
    },
    [persistOrQueue]
  );

  const addReminder = useCallback(
    async (input: {
      kind: ReminderKind;
      title: string;
      eventType?: EventType;
      eventDate?: string | null;
      notes?: string | null;
    }) => {
      const clean = input.title.trim();
      if (!clean) return;
      const record: HealthReminder = {
        id: createUuid(),
        kind: input.kind,
        title: clean,
        event_type:
          input.eventType ?? (input.kind === 'medicine' ? 'daily_med' : 'vaccine'),
        event_date: input.eventDate || null,
        notes: input.notes?.trim() ? input.notes.trim() : null,
        last_given_date: null,
        last_given_by: null,
        last_given_at: null,
        created_by: activeParent,
        created_at: new Date().toISOString(),
      };
      setReminders((prev) => [...prev, record]);
      await persistOrQueue(
        'reminders',
        'upsert',
        record.id,
        record as unknown as Record<string, unknown>
      );
    },
    [activeParent, persistOrQueue]
  );

  const toggleMedicineGivenToday = useCallback(
    async (reminder: HealthReminder) => {
      const todayKey = getLocalDateKey();
      const alreadyGivenToday = reminder.last_given_date === todayKey;
      const now = new Date().toISOString();

      const patch = alreadyGivenToday
        ? {
            last_given_date: null,
            last_given_by: null,
            last_given_at: null,
          }
        : {
            last_given_date: todayKey,
            last_given_by: activeParent,
            last_given_at: now,
          };

      setReminders((prev) =>
        prev.map((r) => (r.id === reminder.id ? { ...r, ...patch } : r))
      );
      await persistOrQueue('reminders', 'update', reminder.id, patch);
    },
    [activeParent, persistOrQueue]
  );

  const deleteReminder = useCallback(
    async (id: string) => {
      setReminders((prev) => prev.filter((r) => r.id !== id));
      await persistOrQueue('reminders', 'delete', id);
    },
    [persistOrQueue]
  );

  const sendSos = useCallback(
    async (message: string) => {
      const clean = message.trim();
      if (!clean) return;
      const now = new Date().toISOString();
      const record: SosAlert = {
        id: createUuid(),
        message: clean,
        posted_by: activeParent,
        posted_at: now,
        acknowledged_by: null,
        acknowledged_at: null,
        is_active: true,
        cleared_by: null,
        cleared_at: null,
        created_at: now,
      };
      setSosAlerts((prev) => [record, ...prev]);
      await persistOrQueue(
        'sos_alerts',
        'upsert',
        record.id,
        record as unknown as Record<string, unknown>
      );
    },
    [activeParent, persistOrQueue]
  );

  const acknowledgeSos = useCallback(
    async (id: string) => {
      const now = new Date().toISOString();
      const patch = {
        acknowledged_by: activeParent,
        acknowledged_at: now,
      };
      setSosAlerts((prev) =>
        prev.map((alert) => (alert.id === id ? { ...alert, ...patch } : alert))
      );
      await persistOrQueue('sos_alerts', 'update', id, patch);
    },
    [activeParent, persistOrQueue]
  );

  const clearSos = useCallback(
    async (id: string) => {
      const now = new Date().toISOString();
      const patch = {
        is_active: false,
        cleared_by: activeParent,
        cleared_at: now,
      };
      setSosAlerts((prev) => prev.filter((alert) => alert.id !== id));
      await persistOrQueue('sos_alerts', 'update', id, patch);
    },
    [activeParent, persistOrQueue]
  );

  const toggleChecklistItem = useCallback(
    async (itemId: string) => {
      const existing = checklist.find((c) => c.id === itemId);
      const record: ChecklistProgress = {
        id: itemId,
        completed: !(existing?.completed ?? false),
        updated_by: activeParent,
        updated_at: new Date().toISOString(),
      };
      setChecklist((prev) => upsertById(prev, record));
      await persistOrQueue(
        'checklist_progress',
        'upsert',
        record.id,
        record as unknown as Record<string, unknown>
      );
    },
    [activeParent, checklist, persistOrQueue]
  );

  const activeSos = sosAlerts.find((a) => a.is_active) ?? null;

  return {
    logs,
    tasks,
    reminders,
    activeSos,
    checklist,
    isOnline,
    isSyncing,
    pendingSyncCount,
    realtimeConnected,
    supabaseConfigured,
    syncError,
    syncOfflineQueue,
    fetchAllFromSupabase,
    addLog,
    deleteLog,
    addTask,
    updateTaskStatus,
    deleteTask,
    addReminder,
    toggleMedicineGivenToday,
    deleteReminder,
    sendSos,
    acknowledgeSos,
    clearSos,
    toggleChecklistItem,
  };
}
