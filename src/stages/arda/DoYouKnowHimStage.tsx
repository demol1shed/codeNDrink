import { useRef, useState } from 'react';
import type { StageProps } from '../../types/captcha';

// Photo arrives later: set to '/images/arda/gizemli-adam.jpg' and the placeholder disappears.
const PHOTO_SRC = '';

const REACTIONS = {
  evet: [
    'Tanıyorsan neden adını bilmiyorsun? Şüpheli.',
    'Harika. Ama o seni tanımıyor, karşılıklı değil.',
    'Demek tanıyorsun. Bu bilgiyi bir yere not ettik.',
  ],
  hayir: [
    'Tanımıyorsun demek. Peki o seni tanıyor, hiç düşündün mü?',
    'Doğru cevap, ama yanlış sebeple verdin.',
    'Emin misin? Bu adam seni tanıyor gibi bakıyor.',
  ],
} as const;

type Answer = keyof typeof REACTIONS;

const pickOne = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

function Placeholder() {
  return (
    <svg
      viewBox="0 0 200 240"
      className="h-full w-full"
      role="img"
      aria-label="Gizemli adamın fotoğrafı (yer tutucu)"
    >
      <rect width="200" height="240" fill="#334155" />
      <circle cx="100" cy="90" r="42" fill="#94a3b8" />
      <path d="M30 240 C30 165 70 148 100 148 C130 148 170 165 170 240 Z" fill="#94a3b8" />
      <text x="100" y="105" fontSize="46" fill="#334155" textAnchor="middle" fontFamily="system-ui, sans-serif">
        ?
      </text>
    </svg>
  );
}

export default function DoYouKnowHimStage({ onPass, onInteraction }: StageProps) {
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [reaction, setReaction] = useState('');
  const startedAt = useRef(Date.now());

  const choose = (a: Answer) => {
    onInteraction?.();
    setAnswer(a);
    setReaction(pickOne(REACTIONS[a]));
  };

  const next = () => {
    onInteraction?.();
    onPass({ attempts: 1, timeSpentMs: Date.now() - startedAt.current, note: answer ?? undefined });
  };

  return (
    <section className="flex flex-col items-center gap-4 p-4">
      <h2 className="text-xl font-semibold">Bu adamı tanıyor musunuz?</h2>
      <div className="h-[240px] w-[200px] overflow-hidden rounded-lg border border-gray-300">
        {PHOTO_SRC ? (
          <img src={PHOTO_SRC} alt="Gizemli adam" className="h-full w-full object-cover" />
        ) : (
          <Placeholder />
        )}
      </div>
      {answer === null ? (
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => choose('evet')}
            className="rounded-lg bg-green-600 px-6 py-2 font-semibold text-white hover:bg-green-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Evet
          </button>
          <button
            type="button"
            onClick={() => choose('hayir')}
            className="rounded-lg bg-red-600 px-6 py-2 font-semibold text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Hayır
          </button>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <p className="max-w-sm text-center" role="status" aria-live="polite">
            {reaction}
          </p>
          <button
            type="button"
            autoFocus
            onClick={next}
            className="rounded-lg bg-blue-600 px-6 py-2 font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Sıradaki doğrulamaya geç
          </button>
        </div>
      )}
    </section>
  );
}
