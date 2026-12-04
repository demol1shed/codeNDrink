import { useRef, useState } from 'react';
import type { StageProps } from '../../types/captcha';

const COLS = 3;
const CELLS = COLS * COLS;
const BASE_W = 40; // CSS px; SVG is drawn 1:1 (no viewBox scaling) so the 2px gap stays exact
const ODD_W = BASE_W + 2;
const H = 96;

const TAUNTS = [
  'Yanlış. Bir robot bile 2 pikseli görürdü.',
  'Hayır. Gözlerin mi yoksa şüphe puanın mı bozuk?',
  'Olmadı. Cetvelle bakmayı denedin mi?',
  'Yanlış lamba. Doğrusu bunun yanındaki değil.',
];

function TrafficLight({ width }: { width: number }) {
  const cx = width / 2;
  return (
    <svg width={width} height={H} viewBox={`0 0 ${width} ${H}`} aria-hidden="true" focusable="false">
      <rect x="0" y="0" width={width} height={H} rx="8" fill="#1f2937" />
      <circle cx={cx} cy="20" r="10" fill="#ef4444" />
      <circle cx={cx} cy="48" r="10" fill="#4b5563" />
      <circle cx={cx} cy="76" r="10" fill="#4b5563" />
    </svg>
  );
}

export default function MicroDiffGridStage({ onPass, onFail, onInteraction }: StageProps) {
  const [oddIndex] = useState(() => Math.floor(Math.random() * CELLS));
  const [attempts, setAttempts] = useState(0);
  const [message, setMessage] = useState('');
  const startedAt = useRef(Date.now());

  const pick = (i: number) => {
    onInteraction?.();
    const next = attempts + 1;
    setAttempts(next);
    if (i === oddIndex) {
      setMessage('');
      onPass({ attempts: next, timeSpentMs: Date.now() - startedAt.current });
      return;
    }
    const taunt = TAUNTS[(next - 1) % TAUNTS.length];
    setMessage(taunt);
    onFail(taunt, 5);
  };

  return (
    <section className="flex flex-col items-center gap-4 p-4">
      <h2 className="text-xl font-semibold text-center">
        Diğerlerinden tam 2 piksel daha geniş olan trafik lambasını seçin
      </h2>
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Trafik lambaları">
        {Array.from({ length: CELLS }, (_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => pick(i)}
            aria-label={`Trafik lambası ${i + 1}`}
            className="flex h-[120px] w-[120px] items-center justify-center rounded-lg border border-gray-300 bg-white hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <TrafficLight width={i === oddIndex ? ODD_W : BASE_W} />
          </button>
        ))}
      </div>
      <p className="min-h-6 text-sm text-red-600" role="status" aria-live="polite">
        {message}
      </p>
    </section>
  );
}
