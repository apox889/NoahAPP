import type { BabyLog } from '@/types/babysync';

export const STANDARD_WAKE_WINDOW_MINUTES = 135; // 2h 15m
export const SHORT_NAP_WAKE_WINDOW_MINUTES = 105; // 1h 45m
export const CATNAP_THRESHOLD_MINUTES = 35;
export const CATNAP_BRIDGE_MIN = 18;
export const CATNAP_BRIDGE_MAX = 25;
export const NAP_WARNING_MINUTES = 15;

export interface LiveSleepStatus {
  state: 'sleeping' | 'awake' | 'unknown';
  sinceIso: string | null;
  elapsedMinutes: number;
  elapsedLabel: string;
  wakeWindowMinutes: number;
  lastNapDurationMinutes: number | null;
  wasShortCatnap: boolean;
  nextNapTargetIso: string | null;
  minutesUntilNap: number | null;
  isApproachingNap: boolean;
  isCatnapBridgeWindow: boolean;
}

export interface LiveSummary {
  sleep: LiveSleepStatus;
  lastFeed: {
    log: BabyLog;
    elapsedLabel: string;
    detailLabel: string;
  } | null;
  lastDiaper: {
    log: BabyLog;
    elapsedLabel: string;
    detailLabel: string;
  } | null;
}

export function formatDurationMinutes(totalMinutes: number): string {
  const safe = Math.max(0, Math.floor(totalMinutes));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hours === 0) {
    return `${mins}m`;
  }
  return `${hours}h ${mins}m`;
}

export function formatAwakeHoursMinutes(totalMinutes: number): string {
  const safe = Math.max(0, Math.floor(totalMinutes));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  return `${hours}h ${mins}m`;
}

export function formatTimeShort(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isSameLocalDay(isoString: string, reference: Date = new Date()): boolean {
  return getLocalDateKey(new Date(isoString)) === getLocalDateKey(reference);
}

export function sortLogsDesc(logs: BabyLog[]): BabyLog[] {
  return [...logs].sort(
    (a, b) => new Date(b.logged_at).getTime() - new Date(a.logged_at).getTime()
  );
}

export function findOpenSleepStart(logs: BabyLog[], beforeIso?: string): BabyLog | null {
  const sorted = sortLogsDesc(logs).filter((log) => {
    if (log.category !== 'sleep') return false;
    if (!beforeIso) return true;
    return new Date(log.logged_at).getTime() <= new Date(beforeIso).getTime();
  });
  const latestSleep = sorted[0];
  if (latestSleep && latestSleep.action === 'sleep_start') {
    return latestSleep;
  }
  return null;
}

export function computeNapDurationMinutes(
  logs: BabyLog[],
  sleepEndLog: BabyLog
): number | null {
  if (
    typeof sleepEndLog.duration_minutes === 'number' &&
    sleepEndLog.duration_minutes >= 0
  ) {
    return sleepEndLog.duration_minutes;
  }
  const endMs = new Date(sleepEndLog.logged_at).getTime();
  const priorStart = sortLogsDesc(logs).find(
    (log) =>
      log.category === 'sleep' &&
      log.action === 'sleep_start' &&
      new Date(log.logged_at).getTime() < endMs
  );
  if (!priorStart) return null;
  return Math.max(1, Math.round((endMs - new Date(priorStart.logged_at).getTime()) / 60000));
}

export function computeLiveSummary(logs: BabyLog[], nowMs: number = Date.now()): LiveSummary {
  const sorted = sortLogsDesc(logs);

  const sleepLogs = sorted.filter((l) => l.category === 'sleep');
  const latestSleep = sleepLogs[0] ?? null;

  let sleep: LiveSleepStatus = {
    state: 'unknown',
    sinceIso: null,
    elapsedMinutes: 0,
    elapsedLabel: 'No sleep logged',
    wakeWindowMinutes: STANDARD_WAKE_WINDOW_MINUTES,
    lastNapDurationMinutes: null,
    wasShortCatnap: false,
    nextNapTargetIso: null,
    minutesUntilNap: null,
    isApproachingNap: false,
    isCatnapBridgeWindow: false,
  };

  if (latestSleep) {
    const sinceMs = new Date(latestSleep.logged_at).getTime();
    const elapsedMinutes = Math.max(0, Math.floor((nowMs - sinceMs) / 60000));

    if (latestSleep.action === 'sleep_start') {
      sleep = {
        state: 'sleeping',
        sinceIso: latestSleep.logged_at,
        elapsedMinutes,
        elapsedLabel: formatDurationMinutes(elapsedMinutes),
        wakeWindowMinutes: STANDARD_WAKE_WINDOW_MINUTES,
        lastNapDurationMinutes: null,
        wasShortCatnap: false,
        nextNapTargetIso: null,
        minutesUntilNap: null,
        isApproachingNap: false,
        isCatnapBridgeWindow:
          elapsedMinutes >= CATNAP_BRIDGE_MIN && elapsedMinutes <= CATNAP_BRIDGE_MAX,
      };
    } else {
      const lastNapDurationMinutes = computeNapDurationMinutes(sorted, latestSleep);
      const wasShortCatnap =
        lastNapDurationMinutes !== null &&
        lastNapDurationMinutes > 0 &&
        lastNapDurationMinutes < CATNAP_THRESHOLD_MINUTES;
      const wakeWindowMinutes = wasShortCatnap
        ? SHORT_NAP_WAKE_WINDOW_MINUTES
        : STANDARD_WAKE_WINDOW_MINUTES;

      const targetMs = sinceMs + wakeWindowMinutes * 60000;
      const minutesUntilNap = Math.round((targetMs - nowMs) / 60000);

      sleep = {
        state: 'awake',
        sinceIso: latestSleep.logged_at,
        elapsedMinutes,
        elapsedLabel: formatAwakeHoursMinutes(elapsedMinutes),
        wakeWindowMinutes,
        lastNapDurationMinutes,
        wasShortCatnap,
        nextNapTargetIso: new Date(targetMs).toISOString(),
        minutesUntilNap,
        isApproachingNap: minutesUntilNap <= NAP_WARNING_MINUTES,
        isCatnapBridgeWindow: false,
      };
    }
  }

  const latestFeed = sorted.find((l) => l.category === 'feed') ?? null;
  const lastFeed = latestFeed
    ? {
        log: latestFeed,
        elapsedLabel: `${formatDurationMinutes(
          Math.max(0, Math.floor((nowMs - new Date(latestFeed.logged_at).getTime()) / 60000))
        )} ago`,
        detailLabel: formatFeedDetail(latestFeed),
      }
    : null;

  const latestDiaper = sorted.find((l) => l.category === 'diaper') ?? null;
  const lastDiaper = latestDiaper
    ? {
        log: latestDiaper,
        elapsedLabel: `${formatDurationMinutes(
          Math.max(0, Math.floor((nowMs - new Date(latestDiaper.logged_at).getTime()) / 60000))
        )} ago`,
        detailLabel: formatDiaperDetail(latestDiaper),
      }
    : null;

  return { sleep, lastFeed, lastDiaper };
}

export function formatFeedDetail(log: BabyLog): string {
  if (log.action === 'breastfed') return 'Breastfed (Mom)';
  if (log.action === 'expressed') {
    return log.amount_ml ? `Expressed Milk (${log.amount_ml}ml)` : 'Expressed Milk';
  }
  if (log.action === 'solid') {
    return log.notes ? `Solid Food (${log.notes})` : 'Solid Food';
  }
  return 'Feed';
}

export function formatDiaperDetail(log: BabyLog): string {
  if (log.action === 'pee') return 'Pee';
  if (log.action === 'poop') return 'Poop';
  if (log.action === 'both') return 'Both';
  return 'Diaper';
}
