import { useEffect, useState, type ReactNode } from 'react';
import { cn } from '../../utils/cn';
import TenDollarBait from './TenDollarBait';
import Toast, { type ToastMessage } from './Toast';

interface GameShellProps {
  suspicionScore: number; // 0-100
  startedAt: number; // epoch ms
  toast: ToastMessage | null;
  children: ReactNode;
}

// Ticks on its own so the active stage does not re-render every second.
function LifeCounter({ startedAt }: { startedAt: number }) {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const seconds = Math.max(0, Math.floor((now - startedAt) / 1000));
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');

  return (
    <p>
      Harcanan ömür: <span className="font-mono font-bold">{`${mm}:${ss}`}</span>
    </p>
  );
}

export default function GameShell({ suspicionScore, startedAt, toast, children }: GameShellProps) {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-gray-50 font-sans text-gray-900">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-gray-200 bg-white px-4 py-3 text-sm">
        <div className="flex items-center gap-3">
          <p>
            Robotluk Olasılığı: <span className="font-mono font-bold">%{suspicionScore}</span>
          </p>
          <div
            role="meter"
            aria-label="Şüphe metre"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={suspicionScore}
            className="h-3 w-40 overflow-hidden rounded-full bg-gray-200"
          >
            <div
              className={cn(
                'h-full transition-all',
                suspicionScore >= 70 ? 'bg-red-600' : suspicionScore >= 40 ? 'bg-amber-500' : 'bg-green-600',
              )}
              style={{ width: `${suspicionScore}%` }}
            />
          </div>
        </div>
        <LifeCounter startedAt={startedAt} />
      </header>

      {/* m-auto centers without clipping the top when a stage is taller than the area */}
      <main className="flex min-h-0 flex-1 overflow-auto p-4">
        <div className="m-auto">{children}</div>
      </main>

      <TenDollarBait />
      <Toast toast={toast} />
    </div>
  );
}
