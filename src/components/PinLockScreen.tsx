'use client';

import { useState } from 'react';
import { Delete, Lock, MoonStar, ShieldCheck } from 'lucide-react';

interface PinLockScreenProps {
  onUnlock: () => void;
}

const PIN_STORAGE_KEY = 'babysync_family_pin_v1';
const UNLOCKED_STORAGE_KEY = 'babysync_pin_unlocked_v1';

export function isPinUnlockedInStorage(): boolean {
  if (typeof window === 'undefined') return false;
  return window.localStorage.getItem(UNLOCKED_STORAGE_KEY) === 'true';
}

export function lockPinInStorage(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(UNLOCKED_STORAGE_KEY);
}

function getExpectedPin(): string | null {
  const envPin = (process.env.NEXT_PUBLIC_FAMILY_PIN ?? '').trim();
  if (/^\d{4}$/.test(envPin)) {
    return envPin;
  }
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem(PIN_STORAGE_KEY);
    if (saved && /^\d{4}$/.test(saved)) {
      return saved;
    }
  }
  return null;
}

export function PinLockScreen({ onUnlock }: PinLockScreenProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [expectedPin, setExpectedPin] = useState<string | null>(() => getExpectedPin());
  const isFirstSetup = expectedPin === null;

  const handleDigit = (digit: string) => {
    if (pin.length >= 4) return;
    setError(null);
    const next = `${pin}${digit}`;
    setPin(next);

    if (next.length === 4) {
      if (isFirstSetup) {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(PIN_STORAGE_KEY, next);
          window.localStorage.setItem(UNLOCKED_STORAGE_KEY, 'true');
        }
        setExpectedPin(next);
        onUnlock();
      } else if (next === expectedPin) {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(UNLOCKED_STORAGE_KEY, 'true');
        }
        onUnlock();
      } else {
        setError('Incorrect PIN. Try again.');
        setTimeout(() => {
          setPin('');
        }, 320);
      }
    }
  };

  const handleBackspace = () => {
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setError(null);
    setPin('');
  };

  return (
    <div className="min-h-dvh surface-app flex flex-col items-center justify-center px-6 py-8 select-none">
      <div className="w-full max-w-xs flex flex-col items-center">
        <div className="w-16 h-16 rounded-2xl surface-card border flex items-center justify-center mb-4 shadow-lg shadow-indigo-950/20">
          {isFirstSetup ? (
            <ShieldCheck className="w-8 h-8 text-indigo-400" />
          ) : (
            <MoonStar className="w-8 h-8 text-indigo-400" />
          )}
        </div>

        <h1 className="text-xl font-semibold tracking-tight text-primary">
          BabySync
        </h1>
        <p className="text-sm text-secondary mt-1 text-center">
          {isFirstSetup
            ? 'Set a 4-digit Family PIN for this phone'
            : 'Enter your 4-digit Family PIN'}
        </p>

        {/* PIN dots */}
        <div className="flex items-center gap-4 my-7" aria-label="PIN progress">
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < pin.length;
            return (
              <div
                key={idx}
                className={`w-4 h-4 rounded-full border transition-all duration-150 ${
                  error
                    ? 'bg-rose-500/80 border-rose-400 scale-110'
                    : filled
                    ? 'bg-indigo-400 border-indigo-300 scale-110 shadow-[0_0_10px_rgba(129,140,248,0.45)]'
                    : 'border-slate-600/60 bg-transparent'
                }`}
              />
            );
          })}
        </div>

        <div className="h-5 mb-3 flex items-center justify-center">
          {error ? (
            <span className="text-xs font-medium text-rose-400">{error}</span>
          ) : isFirstSetup ? (
            <span className="text-xs text-muted flex items-center gap-1">
              <Lock className="w-3 h-3" /> Saved locally after first entry
            </span>
          ) : null}
        </div>

        {/* Thumb-friendly numeric keypad */}
        <div className="grid grid-cols-3 gap-3.5 w-full">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              className="h-16 rounded-2xl surface-card border text-2xl font-medium text-primary active:scale-95 active:bg-indigo-500/20 transition-all flex items-center justify-center"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={handleClear}
            className="h-16 rounded-2xl surface-card border text-xs font-medium text-secondary active:scale-95 transition-all flex items-center justify-center"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-16 rounded-2xl surface-card border text-2xl font-medium text-primary active:scale-95 active:bg-indigo-500/20 transition-all flex items-center justify-center"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Backspace"
            className="h-16 rounded-2xl surface-card border text-secondary active:scale-95 transition-all flex items-center justify-center"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
