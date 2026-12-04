import { useRef, useState } from 'react';
import type { StageProps } from '../../types/captcha';
import { PROMPTS, type Cell } from './absurdGridData';

const TAUNTS = [
  'Yanlış. Bu kadar net bir şeyi kaçırmak çok insani.',
  'Olmadı. Melankoli bile sana küsüyor.',
  'Hayır. Bir robot bunu sezgisel olarak bilirdi.',
  'Yanlış kareler. Ya da doğru kareler yanlış anlaşıldı.',
];

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function CellArt({ cell }: { cell: Cell }) {
  // alt is empty on purpose: the button's aria-label already names the cell.
  return <img src={cell.img} alt="" draggable={false} className="h-full w-full object-cover" />;
}

export default function AbsurdGridStage({ onPass, onFail, onInteraction }: StageProps) {
  // Prompt and cell order are rolled on every mount (SPEC section 0).
  const [prompt] = useState(() => PROMPTS[Math.floor(Math.random() * PROMPTS.length)]);
  const [cells] = useState(() => shuffle(prompt.cells));
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [attempts, setAttempts] = useState(0);
  const [message, setMessage] = useState('');
  const startedAt = useRef(Date.now());

  const toggle = (i: number) => {
    onInteraction?.();
    setMessage('');
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(i)) next.add(i);
      return next;
    });
  };

  const verify = () => {
    onInteraction?.();
    const next = attempts + 1;
    setAttempts(next);
    const correct = cells.every((c, i) => c.ok === selected.has(i));
    if (correct) {
      setMessage('');
      onPass({ attempts: next, timeSpentMs: Date.now() - startedAt.current });
      return;
    }
    const taunt = TAUNTS[(next - 1) % TAUNTS.length];
    setMessage(taunt);
    onFail(taunt, 4);
  };

  return (
    <section className="flex flex-col items-center gap-3 p-4">
      <h2 className="max-w-xl text-center text-xl font-semibold">{prompt.title}</h2>
      <div className="grid grid-cols-3 gap-2" role="group" aria-label={prompt.title}>
        {cells.map((cell, i) => (
          <button
            key={cell.name}
            type="button"
            onClick={() => toggle(i)}
            aria-pressed={selected.has(i)}
            aria-label={cell.name}
            className={`h-[120px] w-[120px] overflow-hidden rounded-lg border-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
              selected.has(i) ? 'border-blue-600' : 'border-transparent'
            }`}
          >
            <CellArt cell={cell} />
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={verify}
        className="rounded-lg bg-blue-600 px-6 py-2 font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        Doğrula
      </button>
      <p className="min-h-6 text-sm text-red-600" role="status" aria-live="polite">
        {message}
      </p>
    </section>
  );
}
