export type ParentRole = 'Mom' | 'Dad';

export type LogCategory = 'sleep' | 'feed' | 'diaper';

export type LogAction =
  | 'sleep_start'
  | 'sleep_end'
  | 'breastfed'
  | 'expressed'
  | 'solid'
  | 'pee'
  | 'poop'
  | 'both';

export interface BabyLog {
  id: string;
  category: LogCategory;
  action: LogAction;
  logged_by: ParentRole;
  logged_at: string;
  amount_ml: number | null;
  duration_minutes: number | null;
  notes: string | null;
  created_at?: string;
}

export type TaskStatus = 'pending' | 'later' | 'done';

export interface CoParentTask {
  id: string;
  title: string;
  status: TaskStatus;
  added_by: ParentRole;
  completed_by: ParentRole | null;
  completed_at: string | null;
  created_at: string;
  updated_at?: string;
}

export type ReminderKind = 'medicine' | 'event';
export type EventType = 'daily_med' | 'vaccine' | 'pediatrician' | 'milestone';

export interface HealthReminder {
  id: string;
  kind: ReminderKind;
  title: string;
  event_type: EventType | null;
  event_date: string | null; // YYYY-MM-DD
  notes: string | null;
  last_given_date: string | null; // YYYY-MM-DD
  last_given_by: ParentRole | null;
  last_given_at: string | null;
  created_by: ParentRole;
  created_at: string;
}

export interface SosAlert {
  id: string;
  message: string;
  posted_by: ParentRole;
  posted_at: string;
  acknowledged_by: ParentRole | null;
  acknowledged_at: string | null;
  is_active: boolean;
  cleared_by: ParentRole | null;
  cleared_at: string | null;
  created_at?: string;
}

export interface ChecklistProgress {
  id: string;
  completed: boolean;
  updated_by: ParentRole | null;
  updated_at: string;
}

export type OfflineTable =
  | 'logs'
  | 'tasks'
  | 'reminders'
  | 'sos_alerts'
  | 'checklist_progress';

export interface OfflineOperation {
  opId: string;
  table: OfflineTable;
  type: 'upsert' | 'update' | 'delete';
  id: string;
  payload?: Record<string, unknown>;
  queuedAt: string;
}
