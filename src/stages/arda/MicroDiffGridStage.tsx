import { useRef, useState } from 'react';
import type { StageProps } from '../../types/captcha';

const COLS = 3;
const CELLS = COLS * COLS;
const PHOTO = '/images/arda/microdiff/trafik-lambasi.jpg'; // 120x288 source, shown at 3x density
const BASE_W = 40; // CSS px; explicit inline width/height so the 2px gap stays exact
const ODD_W = BASE_W + 2;
const H = 96;

const TAUNTS = [
  'Yanlış. Bir robot bile 2 pikseli görürdü.',
  'Hayır. Gözlerin mi yoksa şüphe puanın mı bozuk?',
  'Olmadı. Cetvelle bakmayı denedin mi?',
  'Yanlış lamba. Doğrusu bunun yanındaki değil.',
];

function TrafficLight({ width }: { width: number }) {
  // Same photo in every cell; only the rendered width differs. Inline style beats Tailwind's `height: auto`.
  return (
    <img
      src={PHOTO}
      alt=""
      draggable={false}
      style={{ width, height: H, flexShrink: 0, objectFit: 'fill' }}
    />
  );
}

export default function MicroDiffGridStage({ onPass, onFail, onInteraction }: StageProps) {
  const [oddIndex] = useState(() => Math.floor(Math.random() * CELLS));
  const startedAt = useRef(Date.now());

  // A wrong pick ends the challenge (onFail starts a new random one); the toast shows the taunt.
  const pick = (i: number) => {
    onInteraction?.();
    if (i === oddIndex) {
      onPass({ attempts: 1, timeSpentMs: Date.now() - startedAt.current });
      return;
    }
    onFail(TAUNTS[Math.floor(Math.random() * TAUNTS.length)], 5);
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
    </section>
  );
}
