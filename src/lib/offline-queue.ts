import { getSupabaseClient } from '@/lib/supabase';
import type { OfflineOperation } from '@/types/babysync';

const QUEUE_KEY = 'babysync_offline_queue_v1';

export function loadOfflineQueue(): OfflineOperation[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveOfflineQueue(queue: OfflineOperation[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // Ignore storage quota errors
  }
}

export function enqueueOfflineOp(
  op: Omit<OfflineOperation, 'opId' | 'queuedAt'>
): OfflineOperation[] {
  const current = loadOfflineQueue();
  const next: OfflineOperation[] = [
    ...current,
    {
      ...op,
      opId:
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      queuedAt: new Date().toISOString(),
    },
  ];
  saveOfflineQueue(next);
  return next;
}

async function executeOperation(op: OfflineOperation): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;

  if (op.type === 'upsert' && op.payload) {
    const { error } = await client
      .from(op.table)
      .upsert(op.payload, { onConflict: 'id' });
    return !error;
  }

  if (op.type === 'update' && op.payload) {
    const { error } = await client
      .from(op.table)
      .update(op.payload)
      .eq('id', op.id);
    return !error;
  }

  if (op.type === 'delete') {
    const { error } = await client.from(op.table).delete().eq('id', op.id);
    return !error;
  }

  return true;
}

export async function flushOfflineQueue(): Promise<{
  flushed: number;
  remaining: OfflineOperation[];
}> {
  const queue = loadOfflineQueue();
  if (queue.length === 0) {
    return { flushed: 0, remaining: [] };
  }

  const client = getSupabaseClient();
  if (!client || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return { flushed: 0, remaining: queue };
  }

  let flushed = 0;
  const remaining: OfflineOperation[] = [];

  for (let i = 0; i < queue.length; i += 1) {
    const op = queue[i];
    try {
      const ok = await executeOperation(op);
      if (ok) {
        flushed += 1;
      } else {
        remaining.push(...queue.slice(i));
        break;
      }
    } catch {
      remaining.push(...queue.slice(i));
      break;
    }
  }

  saveOfflineQueue(remaining);
  return { flushed, remaining };
}
