'use client';

import { useState, type FormEvent } from 'react';
import { AlertTriangle, Check, Send, X } from 'lucide-react';
import { formatTimeShort } from '@/lib/sleep-engine';
import type { ParentRole, SosAlert } from '@/types/babysync';

interface SosBannerProps {
  activeSos: SosAlert | null;
  activeParent: ParentRole;
  onSendSos: (message: string) => Promise<void>;
  onAcknowledgeSos: (id: string) => Promise<void>;
  onClearSos: (id: string) => Promise<void>;
}

export function SosBanner({
  activeSos,
  activeParent,
  onSendSos,
  onAcknowledgeSos,
  onClearSos,
}: SosBannerProps) {
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const clean = note.trim();
    if (!clean || sending) return;
    setSending(true);
    try {
      await onSendSos(clean);
      setNote('');
    } finally {
      setSending(false);
    }
  };

  if (activeSos) {
    const isAcked = Boolean(activeSos.acknowledged_by);
    const ackedByMe = activeSos.acknowledged_by === activeParent;

    return (
      <div className="px-3.5 pt-2.5">
        <div className="max-w-lg mx-auto rounded-2xl border border-amber-400/50 bg-gradient-to-r from-amber-500/20 via-rose-500/15 to-amber-500/20 px-3.5 py-3 shadow-lg shadow-amber-950/20 animate-soft-pulse">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Urgent SOS • {activeSos.posted_by} ({formatTimeShort(activeSos.posted_at)})
                </span>
                {isAcked && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                    <Check className="w-3 h-3" />
                    Seen by {activeSos.acknowledged_by}
                  </span>
                )}
              </div>
              <p className="text-sm font-medium text-primary mt-1 leading-snug break-words">
                {activeSos.message}
              </p>

              <div className="flex items-center gap-2 mt-2.5">
                <button
                  type="button"
                  disabled={ackedByMe}
                  onClick={() => void onAcknowledgeSos(activeSos.id)}
                  className={`flex-1 h-9 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
                    ackedByMe
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 cursor-default'
                      : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  {ackedByMe ? `Seen by ${activeParent}` : 'Acknowledge'}
                </button>
                <button
                  type="button"
                  onClick={() => void onClearSos(activeSos.id)}
                  className="h-9 px-3.5 rounded-xl text-xs font-semibold surface-card border text-secondary hover:text-primary flex items-center justify-center gap-1 active:scale-95 transition-all"
                >
                  <X className="w-3.5 h-3.5" />
                  Clear
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="px-3.5 pt-2.5">
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="max-w-lg mx-auto flex items-center gap-2 surface-card border rounded-2xl p-1.5 pl-3"
      >
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Post urgent note for partner..."
          className="flex-1 min-w-0 bg-transparent text-sm text-primary placeholder:text-muted focus:outline-none"
        />
        <button
          type="submit"
          disabled={!note.trim() || sending}
          className="h-9 px-3 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-400/30 text-xs font-semibold flex items-center gap-1.5 shrink-0 disabled:opacity-40 active:scale-95 transition-all"
        >
          <Send className="w-3.5 h-3.5" />
          Send SOS
        </button>
      </form>
    </div>
  );
}
