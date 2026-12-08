'use client';

import { useState, type FormEvent } from 'react';
import { Check, Clock, ListTodo, Plus, Trash2 } from 'lucide-react';
import { formatTimeShort } from '@/lib/sleep-engine';
import type { CoParentTask, TaskStatus } from '@/types/babysync';

interface TasksTabProps {
  tasks: CoParentTask[];
  onAddTask: (title: string) => Promise<void>;
  onUpdateStatus: (id: string, status: TaskStatus) => Promise<void>;
  onDeleteTask: (id: string) => Promise<void>;
}

const PRESET_TASKS = [
  'Wash baby clothes',
  'Sterilize bottles',
  'Take trash out',
  'Restock diapers',
  'Prep expressed milk',
];

export function TasksTab({
  tasks,
  onAddTask,
  onUpdateStatus,
  onDeleteTask,
}: TasksTabProps) {
  const [title, setTitle] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onAddTask(title);
    setTitle('');
  };

  const pendingTasks = tasks.filter((t) => t.status === 'pending');
  const laterTasks = tasks.filter((t) => t.status === 'later');
  const doneTasks = tasks.filter((t) => t.status === 'done');

  return (
    <div className="space-y-4">
      {/* Quick Add Input */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="surface-card border rounded-2xl p-2 flex items-center gap-2"
      >
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a co-parent task..."
          className="flex-1 min-w-0 h-10 px-3 rounded-xl surface-input border text-sm placeholder:text-muted focus:outline-none focus:border-indigo-400"
        />
        <button
          type="submit"
          disabled={!title.trim()}
          className="h-10 px-4 rounded-xl bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-40 active:scale-95 transition-all shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add
        </button>
      </form>

      {/* One-Tap Preset Chips */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted px-1">
          Quick Presets
        </p>
        <div className="flex flex-wrap gap-1.5">
          {PRESET_TASKS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => void onAddTask(preset)}
              className="h-8 px-3 rounded-full surface-card border text-xs font-medium text-secondary hover:text-primary active:scale-95 transition-all flex items-center gap-1"
            >
              <Plus className="w-3 h-3 text-indigo-400" />
              {preset}
            </button>
          ))}
        </div>
      </div>

      {/* Pending Section */}
      <TaskSection
        title={`Pending (${pendingTasks.length})`}
        tasks={pendingTasks}
        emptyText="Nothing pending right now."
        onUpdateStatus={onUpdateStatus}
        onDeleteTask={onDeleteTask}
      />

      {/* Snoozed / Later Section */}
      {laterTasks.length > 0 && (
        <TaskSection
          title={`Snoozed / Later (${laterTasks.length})`}
          badge="Later"
          tasks={laterTasks}
          onUpdateStatus={onUpdateStatus}
          onDeleteTask={onDeleteTask}
        />
      )}

      {/* Done Section */}
      {doneTasks.length > 0 && (
        <TaskSection
          title={`Completed (${doneTasks.length})`}
          tasks={doneTasks}
          onUpdateStatus={onUpdateStatus}
          onDeleteTask={onDeleteTask}
        />
      )}
    </div>
  );
}

function TaskSection({
  title,
  badge,
  tasks,
  emptyText,
  onUpdateStatus,
  onDeleteTask,
}: {
  title: string;
  badge?: string;
  tasks: CoParentTask[];
  emptyText?: string;
  onUpdateStatus: (id: string, status: TaskStatus) => Promise<void>;
  onDeleteTask: (id: string) => Promise<void>;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 px-1">
        <ListTodo className="w-3.5 h-3.5 text-muted" />
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
          {title}
        </h3>
        {badge && (
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/25">
            {badge}
          </span>
        )}
      </div>

      {tasks.length === 0 && emptyText ? (
        <div className="surface-card border rounded-2xl p-4 text-center text-xs text-secondary">
          {emptyText}
        </div>
      ) : (
        <div className="space-y-2">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="surface-card border rounded-2xl p-3 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p
                    className={`text-sm font-medium break-words ${
                      task.status === 'done'
                        ? 'line-through text-muted'
                        : 'text-primary'
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="text-[11px] text-secondary mt-0.5">
                    Added by{' '}
                    <span
                      className={
                        task.added_by === 'Mom'
                          ? 'text-rose-300 font-medium'
                          : 'text-sky-300 font-medium'
                      }
                    >
                      {task.added_by}
                    </span>
                    {task.status === 'done' && task.completed_by && task.completed_at
                      ? ` • Done by ${task.completed_by} at ${formatTimeShort(
                          task.completed_at
                        )}`
                      : ''}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void onDeleteTask(task.id)}
                  aria-label="Delete task"
                  className="w-7 h-7 rounded-lg surface-card-soft border flex items-center justify-center text-muted hover:text-rose-400 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => void onUpdateStatus(task.id, 'pending')}
                  className={`h-8 rounded-xl text-xs font-semibold border transition-all active:scale-95 ${
                    task.status === 'pending'
                      ? 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40'
                      : 'surface-card-soft text-secondary hover:text-primary'
                  }`}
                >
                  Pending
                </button>
                <button
                  type="button"
                  onClick={() => void onUpdateStatus(task.id, 'later')}
                  className={`h-8 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1 transition-all active:scale-95 ${
                    task.status === 'later'
                      ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                      : 'surface-card-soft text-secondary hover:text-primary'
                  }`}
                >
                  <Clock className="w-3 h-3" />
                  Later
                </button>
                <button
                  type="button"
                  onClick={() => void onUpdateStatus(task.id, 'done')}
                  className={`h-8 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1 transition-all active:scale-95 ${
                    task.status === 'done'
                      ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                      : 'surface-card-soft text-secondary hover:text-primary'
                  }`}
                >
                  <Check className="w-3 h-3" />
                  Done
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
