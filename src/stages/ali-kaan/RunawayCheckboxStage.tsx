import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { StageProps } from '../../types/captcha';
import { playBoing, playSuccess, playTick } from '../../utils/audio';
import { ARENA, CARD, DANGER_PX, distanceToCard, flee } from './flee';

const DOUBT = 'Emin olamadım, bir daha bas.';

export default function RunawayCheckboxStage({ onPass, onInteraction }: StageProps) {
  const [position, setPosition] = useState({ x: (ARENA.width - CARD.width) / 2, y: (ARENA.height - CARD.height) / 2 });
  // The card gets tired after a random number of escapes, so it can be caught.
  const [escapesLeft, setEscapesLeft] = useState(() => 5 + Math.floor(Math.random() * 4));
  const [checked, setChecked] = useState(false);
  const [doubted, setDoubted] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const startedAt = useRef(Date.now());
  const reducedMotion = useReducedMotion();

  useEffect(() => () => clearTimeout(timer.current), []);

  // Only a mouse is chased away; touch and keyboard users can reach the box directly.
  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || escapesLeft === 0 || checked) return;
    const arena = event.currentTarget.getBoundingClientRect();
    const pointer = { x: event.clientX - arena.left, y: event.clientY - arena.top };
    if (distanceToCard(pointer, position) > DANGER_PX) return;
    setPosition(flee(position, pointer));
    setEscapesLeft(escapesLeft - 1);
  };

  const handleCheck = () => {
    if (checked) return;
    onInteraction?.();
    setChecked(true);
    playTick();
    timer.current = window.setTimeout(
      () => {
        if (!doubted) {
          // Not reported through onFail: the same box has to stay for the second try.
          setChecked(false);
          setDoubted(true);
          playBoing();
          return;
        }
        playSuccess();
        onPass({ attempts: 2, timeSpentMs: Date.now() - startedAt.current });
      },
      doubted ? 700 : 1200,
    );
  };

  return (
    <section className="flex flex-col items-center gap-3">
      <h2 className="text-center text-xl font-semibold">Devam etmek için kutuyu işaretleyin</h2>
      <div
        onPointerMove={handlePointerMove}
        className="relative rounded-xl border border-dashed border-gray-300"
        style={ARENA}
      >
        <motion.label
          initial={false}
          animate={position}
          transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 400, damping: 22 }}
          className="absolute top-0 left-0 flex cursor-pointer items-center gap-3 rounded border border-gray-300 bg-white px-4 shadow-md"
          style={CARD}
        >
          <input
            type="checkbox"
            checked={checked}
            onChange={handleCheck}
            className="h-7 w-7 shrink-0 accent-green-600"
          />
          <span className="flex-1 whitespace-nowrap">Ben robot değilim</span>
          <span aria-hidden="true" className="text-center text-[10px] leading-tight text-gray-500">
            🤖
            <br />
            reTROLLCHA
          </span>
        </motion.label>
      </div>
      <p role="status" className="min-h-6 text-sm font-medium text-red-600">
        {doubted && !checked ? DOUBT : ''}
      </p>
    </section>
  );
}
