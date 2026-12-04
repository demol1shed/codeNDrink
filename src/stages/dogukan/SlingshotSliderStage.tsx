import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Crosshair } from 'lucide-react';
import type { StageProps } from '../../types/captcha';
import { playBoing, playFailTrombone, playSuccess, playTick } from '../../utils/audio';
import { cn } from '../../utils/cn';
import { canPlaySound } from './shared';

// Layout (SVG is drawn 1:1 in CSS px, no viewBox scaling, so a pixel of pull is a pixel).
const SVG_W = 800;
const SVG_H = 170;
const RAIL_Y = 100;
const FORK_X = 270; // the slingshot sits here; the handle rests on it
const RAIL_X0 = 280; // value 0
const PX_PER_UNIT = 5; // value 100 at x = 780
const MAX_PULL_PX = 240;

// Physics: fixed time step, so the same tension always lands on the same value.
const STEP_S = 1 / 240;
const FRICTION = 2.2; // 1/s, exponential slow-down
const MAX_SPEED = 125 * FRICTION; // full tension would coast to ~125 without the wall
const WALL_BOUNCE = 0.45; // speed kept after hitting 100
const STOP_SPEED = 0.05;

const TOLERANCE = 0.5;
const CHARGE_PER_S = 0.4; // keyboard: holding Space/Enter adds 40% tension per second
const RESULT_PAUSE_MS = 1400;
const TARGET_SHIFT_CHANCE = 0.3;

const randomTarget = () => Math.round((20 + Math.random() * 75) * 100) / 100;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const valueToX = (v: number) => RAIL_X0 + clamp(v, 0, 100) * PX_PER_UNIT;

type Phase = 'aiming' | 'flying' | 'result';

const MISS_LINES = [
  (t: string, v: string) => `${t} dedik, ${v} değil.`,
  (t: string, v: string) => `${v}? Bir robot bile ${t} tuttururdu.`,
  (t: string, v: string) => `Hedef ${t}, sen ${v}. Kuşlar da üzgün.`,
  (t: string, v: string) => `${v} mi? ${t} için biraz daha "insan" ol.`,
];

export default function SlingshotSliderStage({ onPass, onFail, onInteraction }: StageProps) {
  const [target, setTarget] = useState(randomTarget);
  const [phase, setPhase] = useState<Phase>('aiming');
  const [tension, setTension] = useState(0); // 0..1
  const [value, setValue] = useState(0);
  const [message, setMessage] = useState('');
  const [hit, setHit] = useState(false);
  const [focused, setFocused] = useState(false);

  const callbacks = useRef({ onPass, onFail, onInteraction });
  callbacks.current = { onPass, onFail, onInteraction };

  const state = useRef({ phase: 'aiming' as Phase, tension: 0, target, attempts: 0, done: false });
  state.current.target = target;
  const startedAt = useRef(performance.now());
  const drag = useRef<{ startX: number; pointerId: number } | undefined>(undefined);
  const charge = useRef<{ frame: number; last: number; dir: 1 | -1 } | undefined>(undefined);
  const flight = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const handleRef = useRef<SVGGElement>(null);

  useEffect(
    () => () => {
      cancelAnimationFrame(flight.current);
      if (charge.current) cancelAnimationFrame(charge.current.frame);
      clearTimeout(timer.current);
    },
    [],
  );

  const setPhaseBoth = (p: Phase) => {
    state.current.phase = p;
    setPhase(p);
  };
  const setTensionBoth = (t: number) => {
    const v = clamp(t, 0, 1);
    state.current.tension = v;
    setTension(v);
  };

  const finish = (landed: number) => {
    const s = state.current;
    s.attempts += 1;
    setPhaseBoth('result');
    const tStr = s.target.toFixed(2);
    const vStr = landed.toFixed(2);

    if (Math.abs(landed - s.target) <= TOLERANCE) {
      setHit(true);
      setMessage(`Tam isabet: ${vStr}. Şimdilik insan gibisin.`);
      if (canPlaySound()) playSuccess();
      timer.current = setTimeout(() => {
        if (s.done) return;
        s.done = true;
        callbacks.current.onPass({
          attempts: s.attempts,
          timeSpentMs: Math.round(performance.now() - startedAt.current),
          note: `${vStr} / ${tStr}`,
        });
      }, RESULT_PAUSE_MS / 2);
      return;
    }

    let reason = MISS_LINES[(s.attempts - 1) % MISS_LINES.length](tStr, vStr);
    const shift = Math.random() < TARGET_SHIFT_CHANCE;
    if (shift) reason += ' Ayrıca hedef değişti, çünkü öyle istedik.';
    setMessage(reason);
    if (canPlaySound()) playFailTrombone();
    callbacks.current.onFail(reason, 3);

    timer.current = setTimeout(() => {
      if (shift) setTarget(randomTarget());
      setValue(0);
      setTensionBoth(0);
      setPhaseBoth('aiming');
    }, RESULT_PAUSE_MS);
  };

  const launch = () => {
    const s = state.current;
    if (s.phase !== 'aiming' || s.tension <= 0) return;
    callbacks.current.onInteraction?.();
    playBoing();
    setMessage('');
    setPhaseBoth('flying');

    let x = 0;
    let v = s.tension * MAX_SPEED;
    const decay = Math.exp(-FRICTION * STEP_S);
    let acc = 0;
    let last = performance.now();

    const step = (now: number) => {
      acc += Math.min(now - last, 100) / 1000;
      last = now;
      while (acc >= STEP_S) {
        acc -= STEP_S;
        x += v * STEP_S;
        v *= decay;
        if (x > 100) {
          x = 100 - (x - 100);
          v = -v * WALL_BOUNCE;
        }
        if (x < 0) {
          x = 0;
          v = 0;
        }
        if (Math.abs(v) < STOP_SPEED) {
          setValue(x);
          finish(x);
          return;
        }
      }
      setValue(x);
      flight.current = requestAnimationFrame(step);
    };
    flight.current = requestAnimationFrame(step);
  };

  // Pointer: grab the stone, pull left, let go.
  const onPointerDown = (e: PointerEvent<SVGGElement>) => {
    if (state.current.phase !== 'aiming') return;
    e.preventDefault();
    handleRef.current?.focus();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    drag.current = { startX: e.clientX + state.current.tension * MAX_PULL_PX, pointerId: e.pointerId };
  };
  const onPointerMove = (e: PointerEvent<SVGGElement>) => {
    if (!drag.current || drag.current.pointerId !== e.pointerId) return;
    setTensionBoth((drag.current.startX - e.clientX) / MAX_PULL_PX);
  };
  const onPointerUp = (e: PointerEvent<SVGGElement>) => {
    if (!drag.current || drag.current.pointerId !== e.pointerId) return;
    drag.current = undefined;
    launch();
  };

  // Keyboard: arrows fine-tune the pull, hold Space/Enter to charge, release to fire.
  const stopCharge = () => {
    if (!charge.current) return false;
    cancelAnimationFrame(charge.current.frame);
    charge.current = undefined;
    return true;
  };
  const onKeyDown = (e: KeyboardEvent<SVGGElement>) => {
    if (state.current.phase !== 'aiming') return;
    const fine = e.shiftKey ? 0.01 : 0.001;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      setTensionBoth(state.current.tension + fine);
      playTick();
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      setTensionBoth(state.current.tension - fine);
      playTick();
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (e.repeat || charge.current) return;
      const c = { frame: 0, last: performance.now(), dir: 1 as 1 | -1 };
      charge.current = c;
      const tick = (now: number) => {
        const dt = Math.min(now - c.last, 100) / 1000;
        c.last = now;
        let t = state.current.tension + c.dir * CHARGE_PER_S * dt;
        if (t >= 1) {
          t = 1;
          c.dir = -1;
        } else if (t <= 0) {
          t = 0;
          c.dir = 1;
        }
        setTensionBoth(t);
        c.frame = requestAnimationFrame(tick);
      };
      c.frame = requestAnimationFrame(tick);
    }
  };
  const onKeyUp = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    if (stopCharge()) launch();
  };

  // Drawing
  const restX = FORK_X;
  const stoneX = phase === 'aiming' ? restX - tension * MAX_PULL_PX : valueToX(value);
  const targetX = valueToX(target);
  const toleranceW = TOLERANCE * 2 * PX_PER_UNIT;
  const forkTopY = RAIL_Y - 46;

  return (
    <section className="flex w-full max-w-[860px] flex-col items-center gap-4 rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm">
      <div className="flex items-center gap-2 text-gray-500">
        <Crosshair className="size-5" aria-hidden="true" />
        <span className="text-sm font-medium uppercase tracking-wide">Hassas Motor Beceri Testi</span>
      </div>
      <h2 className="text-xl font-semibold">
        Taşı sapanla geriye çekip bırakın, tam olarak{' '}
        <span className="font-mono text-red-600 tabular-nums">{target.toFixed(2)}</span> değerine düşürün.
      </h2>

      <svg width={SVG_W} height={SVG_H} className="select-none touch-none overflow-visible">
        {/* rail */}
        <line x1={RAIL_X0} y1={RAIL_Y} x2={valueToX(100)} y2={RAIL_Y} stroke="#d1d5db" strokeWidth="8" strokeLinecap="round" />
        {Array.from({ length: 11 }, (_, i) => (
          <g key={i} aria-hidden="true">
            <line x1={valueToX(i * 10)} y1={RAIL_Y + 8} x2={valueToX(i * 10)} y2={RAIL_Y + 16} stroke="#9ca3af" strokeWidth="2" />
            <text x={valueToX(i * 10)} y={RAIL_Y + 32} textAnchor="middle" fontSize="12" fill="#6b7280" fontFamily="ui-monospace, monospace">
              {i * 10}
            </text>
          </g>
        ))}
        <rect x={valueToX(100) - 2} y={RAIL_Y - 30} width="8" height="44" rx="2" fill="#4b5563" aria-hidden="true" />

        {/* target */}
        <g aria-hidden="true">
          <rect x={targetX - toleranceW / 2} y={RAIL_Y - 22} width={Math.max(toleranceW, 2)} height="30" fill="#fecaca" opacity="0.8" />
          <line x1={targetX} y1={RAIL_Y - 34} x2={targetX} y2={RAIL_Y + 10} stroke="#dc2626" strokeWidth="2" />
          <text x={targetX} y={RAIL_Y - 40} textAnchor="middle" fontSize="13" fontWeight="700" fill="#dc2626" fontFamily="ui-monospace, monospace">
            {target.toFixed(2)}
          </text>
        </g>

        {/* pull zone hint */}
        <g aria-hidden="true" pointerEvents="none">
          <line x1={FORK_X - MAX_PULL_PX} y1={RAIL_Y} x2={FORK_X - 20} y2={RAIL_Y} stroke="#e5e7eb" strokeWidth="2" strokeDasharray="6 6" />
          <text x={FORK_X - MAX_PULL_PX / 2} y={RAIL_Y + 32} textAnchor="middle" fontSize="12" fill="#9ca3af">
            ← geri çek
          </text>
        </g>

        {/* slingshot fork, back band */}
        <g aria-hidden="true" pointerEvents="none">
          <path d={`M ${FORK_X} ${RAIL_Y + 50} L ${FORK_X} ${RAIL_Y} L ${FORK_X - 10} ${forkTopY} M ${FORK_X} ${RAIL_Y} L ${FORK_X + 10} ${forkTopY}`} stroke="#92400e" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {phase === 'aiming' && (
            <line x1={FORK_X - 10} y1={forkTopY} x2={stoneX} y2={RAIL_Y} stroke="#7c2d12" strokeWidth="4" />
          )}
        </g>

        {/* the stone (focusable control) */}
        <g
          ref={handleRef}
          tabIndex={0}
          role="slider"
          aria-label="Sapan gerilimi. Ok tuşlarıyla ayarlayın, Boşluk veya Enter'ı basılı tutup bırakarak fırlatın."
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(tension * 1000) / 10}
          aria-valuetext={`Gerilim yüzde ${(tension * 100).toFixed(1)}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
          onKeyUp={onKeyUp}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            stopCharge();
          }}
          className={cn('outline-none', phase === 'aiming' ? 'cursor-grab active:cursor-grabbing' : 'cursor-default')}
        >
          {focused && <circle cx={stoneX} cy={RAIL_Y} r="22" fill="none" stroke="#2563eb" strokeWidth="3" />}
          <circle cx={stoneX} cy={RAIL_Y} r="28" fill="transparent" />
          <circle cx={stoneX} cy={RAIL_Y} r="15" fill={hit ? '#16a34a' : '#374151'} stroke="#111827" strokeWidth="2" />
          <circle cx={stoneX - 5} cy={RAIL_Y - 5} r="4" fill="#ffffff" opacity="0.5" pointerEvents="none" />
        </g>

        {/* front band, drawn over the stone */}
        {phase === 'aiming' && (
          <line x1={FORK_X + 10} y1={forkTopY} x2={stoneX} y2={RAIL_Y} stroke="#9a3412" strokeWidth="4" aria-hidden="true" pointerEvents="none" />
        )}
      </svg>

      <div className="flex gap-8 font-mono text-sm tabular-nums text-gray-600">
        <span>Gerilim: %{(tension * 100).toFixed(1)}</span>
        <span>Konum: {value.toFixed(2)}</span>
        <span>Hedef: {target.toFixed(2)} ± {TOLERANCE}</span>
      </div>

      <p
        className={cn('min-h-6 text-sm', hit ? 'font-semibold text-green-700' : 'text-red-600')}
        role="status"
        aria-live="polite"
      >
        {message}
      </p>

      <p className="text-xs text-gray-400">
        Fare: taşı tutup sola çekin, bırakın. Klavye: taşa odaklanın, ←/→ ile ayarlayın (Shift ile hızlı), Boşluk'u basılı tutup bırakın.
      </p>
    </section>
  );
}
