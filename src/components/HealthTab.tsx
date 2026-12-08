'use client';

import { useState, type FormEvent } from 'react';
import {
  CalendarHeart,
  Check,
  Pill,
  Plus,
  Sparkles,
  Stethoscope,
  Syringe,
  Trash2,
} from 'lucide-react';
import { formatTimeShort, getLocalDateKey } from '@/lib/sleep-engine';
import type { EventType, HealthReminder, ReminderKind } from '@/types/babysync';

interface HealthTabProps {
  reminders: HealthReminder[];
  onAddReminder: (input: {
    kind: ReminderKind;
    title: string;
    eventType?: EventType;
    eventDate?: string | null;
    notes?: string | null;
  }) => Promise<void>;
  onToggleMedicineToday: (reminder: HealthReminder) => Promise<void>;
  onDeleteReminder: (id: string) => Promise<void>;
}

function getCountdownBadge(dateStr: string | null): {
  label: string;
  tone: 'urgent' | 'soon' | 'normal' | 'past';
} {
  if (!dateStr) return { label: 'No date', tone: 'normal' };
  const today = new Date();
  const todayStart = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  ).getTime();

  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return { label: dateStr, tone: 'normal' };
  const targetStart = new Date(y, m - 1, d).getTime();
  const diffDays = Math.round((targetStart - todayStart) / 86400000);

  if (diffDays === 0) return { label: 'Today', tone: 'urgent' };
  if (diffDays === 1) return { label: 'Tomorrow', tone: 'soon' };
  if (diffDays > 1 && diffDays <= 7) {
    return { label: `In ${diffDays} days`, tone: 'soon' };
  }
  if (diffDays > 7) return { label: `In ${diffDays} days`, tone: 'normal' };
  return { label: `${Math.abs(diffDays)}d ago`, tone: 'past' };
}

function formatReadableDate(dateStr: string | null): string {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(y, m - 1, d).toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function HealthTab({
  reminders,
  onAddReminder,
  onToggleMedicineToday,
  onDeleteReminder,
}: HealthTabProps) {
  const [showMedForm, setShowMedForm] = useState(false);
  const [medTitle, setMedTitle] = useState('');
  const [medNotes, setMedNotes] = useState('');

  const [showEventForm, setShowEventForm] = useState(false);
  const [eventTitle, setEventTitle] = useState('');
  const [eventType, setEventType] = useState<EventType>('vaccine');
  const [eventDate, setEventDate] = useState(() => getLocalDateKey());
  const [eventNotes, setEventNotes] = useState('');

  const todayKey = getLocalDateKey();
  const medicines = reminders.filter((r) => r.kind === 'medicine');
  const events = [...reminders.filter((r) => r.kind === 'event')].sort((a, b) =>
    (a.event_date ?? '9999-12-31').localeCompare(b.event_date ?? '9999-12-31')
  );

  const handleAddMed = async (e: FormEvent) => {
    e.preventDefault();
    if (!medTitle.trim()) return;
    await onAddReminder({
      kind: 'medicine',
      title: medTitle,
      eventType: 'daily_med',
      notes: medNotes,
    });
    setMedTitle('');
    setMedNotes('');
    setShowMedForm(false);
  };

  const handleAddEvent = async (e: FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim()) return;
    await onAddReminder({
      kind: 'event',
      title: eventTitle,
      eventType,
      eventDate: eventDate || null,
      notes: eventNotes,
    });
    setEventTitle('');
    setEventNotes('');
    setShowEventForm(false);
  };

  return (
    <div className="space-y-5">
      {/* Daily Medicine Tracker */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Pill className="w-4 h-4 text-emerald-400" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
              Daily Medicine Tracker
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowMedForm((prev) => !prev)}
            className="h-7 px-2.5 rounded-lg surface-card border text-xs font-medium text-indigo-300 flex items-center gap-1 active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Med
          </button>
        </div>

        {showMedForm && (
          <form
            onSubmit={(e) => void handleAddMed(e)}
            className="surface-card border rounded-2xl p-3 space-y-2"
          >
            <input
              type="text"
              value={medTitle}
              onChange={(e) => setMedTitle(e.target.value)}
              placeholder="Medicine name (e.g. Vitamin D3, Iron drops)"
              className="w-full h-10 px-3 rounded-xl surface-input border text-sm focus:outline-none focus:border-emerald-400"
            />
            <input
              type="text"
              value={medNotes}
              onChange={(e) => setMedNotes(e.target.value)}
              placeholder="Dosage / instructions (optional)"
              className="w-full h-9 px-3 rounded-xl surface-input border text-xs focus:outline-none focus:border-emerald-400"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowMedForm(false)}
                className="h-9 px-3 rounded-xl surface-card-soft border text-xs text-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!medTitle.trim()}
                className="h-9 px-4 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold disabled:opacity-40"
              >
                Save Daily Med
              </button>
            </div>
          </form>
        )}

        {medicines.length === 0 ? (
          <div className="surface-card border rounded-2xl p-4 text-center text-xs text-secondary">
            No daily medicines added yet. Tap &ldquo;Add Med&rdquo; to track Vitamin D3 or syrups.
          </div>
        ) : (
          <div className="space-y-2">
            {medicines.map((med) => {
              const givenToday = med.last_given_date === todayKey;
              return (
                <div
                  key={med.id}
                  className={`surface-card border rounded-2xl p-3 flex items-center justify-between gap-3 transition-colors ${
                    givenToday ? 'border-emerald-400/35 bg-emerald-500/8' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => void onToggleMedicineToday(med)}
                    className="flex-1 flex items-center gap-3 text-left min-w-0 active:scale-[0.99] transition-transform"
                  >
                    <div
                      className={`w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 transition-all ${
                        givenToday
                          ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                          : 'surface-card-soft border-[var(--border-strong)] text-transparent'
                      }`}
                    >
                      <Check className="w-4 h-4 stroke-[3]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-primary truncate">
                        {med.title}
                      </p>
                      {med.notes && (
                        <p className="text-xs text-secondary truncate">{med.notes}</p>
                      )}
                      <p className="text-[11px] mt-0.5">
                        {givenToday && med.last_given_by && med.last_given_at ? (
                          <span className="text-emerald-300 font-medium">
                            Given Today by {med.last_given_by} at{' '}
                            {formatTimeShort(med.last_given_at)}
                          </span>
                        ) : (
                          <span className="text-amber-300/90">
                            Tap to mark Given Today
                          </span>
                        )}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => void onDeleteReminder(med.id)}
                    aria-label="Delete medicine"
                    className="w-8 h-8 rounded-xl surface-card-soft border flex items-center justify-center text-muted hover:text-rose-400 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Upcoming Events & Vaccines */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <CalendarHeart className="w-4 h-4 text-sky-400" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
              Upcoming Events &amp; Vaccines
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowEventForm((prev) => !prev)}
            className="h-7 px-2.5 rounded-lg surface-card border text-xs font-medium text-indigo-300 flex items-center gap-1 active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Event
          </button>
        </div>

        {showEventForm && (
          <form
            onSubmit={(e) => void handleAddEvent(e)}
            className="surface-card border rounded-2xl p-3 space-y-2.5"
          >
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'vaccine', label: 'Vaccine' },
                  { id: 'pediatrician', label: 'Doctor' },
                  { id: 'milestone', label: 'Milestone' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setEventType(opt.id)}
                  className={`h-8 rounded-xl text-xs font-semibold border ${
                    eventType === opt.id
                      ? 'bg-sky-500/20 text-sky-200 border-sky-400/40'
                      : 'surface-card-soft text-secondary'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={eventTitle}
              onChange={(e) => setEventTitle(e.target.value)}
              placeholder="e.g. 6-Month Vaccines (DTaP / Rotavirus)"
              className="w-full h-10 px-3 rounded-xl surface-input border text-sm focus:outline-none focus:border-sky-400"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="h-10 px-3 rounded-xl surface-input border text-xs focus:outline-none focus:border-sky-400"
              />
              <input
                type="text"
                value={eventNotes}
                onChange={(e) => setEventNotes(e.target.value)}
                placeholder="Clinic / notes"
                className="h-10 px-3 rounded-xl surface-input border text-xs focus:outline-none focus:border-sky-400"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowEventForm(false)}
                className="h-9 px-3 rounded-xl surface-card-soft border text-xs text-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!eventTitle.trim()}
                className="h-9 px-4 rounded-xl bg-sky-400 text-slate-950 text-xs font-bold disabled:opacity-40"
              >
                Save Event
              </button>
            </div>
          </form>
        )}

        {events.length === 0 ? (
          <div className="surface-card border rounded-2xl p-4 text-center text-xs text-secondary">
            No upcoming vaccines, pediatrician visits, or milestones yet.
          </div>
        ) : (
          <div className="space-y-2">
            {events.map((ev) => {
              const countdown = getCountdownBadge(ev.event_date);
              return (
                <div
                  key={ev.id}
                  className="surface-card border rounded-2xl p-3 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl surface-card-soft border flex items-center justify-center shrink-0 mt-0.5">
                      {ev.event_type === 'vaccine' ? (
                        <Syringe className="w-4 h-4 text-rose-300" />
                      ) : ev.event_type === 'pediatrician' ? (
                        <Stethoscope className="w-4 h-4 text-sky-300" />
                      ) : (
                        <Sparkles className="w-4 h-4 text-amber-300" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-primary">
                          {ev.title}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                            countdown.tone === 'urgent'
                              ? 'bg-rose-500/20 text-rose-200 border-rose-400/35'
                              : countdown.tone === 'soon'
                              ? 'bg-amber-500/20 text-amber-200 border-amber-400/35'
                              : countdown.tone === 'past'
                              ? 'bg-slate-500/15 text-muted border-[var(--border-subtle)]'
                              : 'bg-sky-500/15 text-sky-200 border-sky-400/30'
                          }`}
                        >
                          {countdown.label}
                        </span>
                      </div>
                      <p className="text-xs text-secondary mt-0.5">
                        {formatReadableDate(ev.event_date)}
                        {ev.notes ? ` • ${ev.notes}` : ''}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void onDeleteReminder(ev.id)}
                    aria-label="Delete event"
                    className="w-8 h-8 rounded-xl surface-card-soft border flex items-center justify-center text-muted hover:text-rose-400 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
