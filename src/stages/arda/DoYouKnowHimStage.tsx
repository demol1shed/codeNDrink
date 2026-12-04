import { useRef, useState } from 'react';
import type { StageProps } from '../../types/captcha';

// Photo arrives later: set to '/images/arda/gizemli-adam.jpg' and the placeholder disappears.
const PHOTO_SRC = '';

const CORRECT = 'Kenan İmirzalıoğlu';
const NAMES = [
  'Mustafa Eren Okumuş',
  'Doğu Karagöz',
  'Doğukan Kamyoncu',
  'Yusuf Efe Taşdelemeyen',
  'Arda Kaan Taşer',
  CORRECT,
];

// Names are never inflected with suffixes, so the templates stay grammatical for any name.
const TAUNTS: ((name: string) => string)[] = [
  (n) => `"${n}" dedin. Hayır.`,
  (n) => `${n}: bu cevap sisteme kaydedildi.`,
  (n) => `Cevabın "${n}". Bir robot daha iyi tahmin ederdi.`,
];

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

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

export default function DoYouKnowHimStage({ onPass, onFail, onInteraction }: StageProps) {
  // Option order is rolled on every mount (SPEC section 0).
  const [options] = useState(() => shuffle(NAMES));
  const [attempts, setAttempts] = useState(0);
  const [message, setMessage] = useState('');
  const startedAt = useRef(Date.now());

  const pick = (name: string) => {
    onInteraction?.();
    const next = attempts + 1;
    setAttempts(next);
    if (name === CORRECT) {
      setMessage('');
      onPass({ attempts: next, timeSpentMs: Date.now() - startedAt.current });
      return;
    }
    const taunt = TAUNTS[(next - 1) % TAUNTS.length](name);
    setMessage(taunt);
    onFail(taunt, 5);
  };

  return (
    <section className="flex flex-col items-center gap-3 p-4">
      <h2 className="text-xl font-semibold">Bu adam kim?</h2>
      <div className="h-[240px] w-[200px] overflow-hidden rounded-lg border border-gray-300">
        {PHOTO_SRC ? (
          <img src={PHOTO_SRC} alt="Gizemli adam" className="h-full w-full object-cover" />
        ) : (
          <Placeholder />
        )}
      </div>
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Şıklar">
        {options.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => pick(name)}
            className="w-[220px] rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            {name}
          </button>
        ))}
      </div>
      <p className="min-h-6 text-sm text-red-600" role="status" aria-live="polite">
        {message}
      </p>
    </section>
  );
}
