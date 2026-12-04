import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Crosshair } from 'lucide-react';
import type { StageProps } from '../../types/captcha';
import { playBoing, playFailTrombone, playSuccess, playTick } from '../../utils/audio';
import { cn } from '../../utils/cn';
import { canPlaySound } from './shared';

// Scene in SVG units; the SVG scales to its box (viewBox), so nothing ever overflows the page.
const VIEW_W = 800;
const VIEW_H = 300;
const GROUND_Y = 250;
const FORK_X = 110;
const REST = { x: FORK_X, y: 165 }; // the pouch, where the stone sits before a pull
const AXIS_X0 = 170; // value 0 on the ground
const PX_PER_UNIT = 6; // value 100 at x = 770
const WALL_X = AXIS_X0 + 100 * PX_PER_UNIT;
const STONE_R = 10;
const MAX_PULL = 100;

// Physics: fixed time step, so the same angle and power always land on the same value.
const STEP_S = 1 / 240;
const GRAVITY = 900; // units/s²
const MAX_SPEED = 860; // a full pull at 45° flies ~130 units before the wall
const GROUND_BOUNCE = 0.3; // vertical speed kept on each bounce
const GROUND_GRIP = 0.7; // horizontal speed kept on each bounce
const ROLL_FRICTION = 3; // 1/s once rolling
const WALL_BOUNCE = 0.5;
const STOP_SPEED = 4;

const MIN_ANGLE = -20;
const MAX_ANGLE = 89;
const TOLERANCE = 0.5;
// onFail ends the challenge (SPEC Faz 0), so misses before the last shot stay inside the stage.
const SHOTS = 3;
const CHARGE_PER_S = 0.4; // keyboard: holding Space/Enter adds 40% power per second
const RESULT_PAUSE_MS = 1400;
const TARGET_SHIFT_CHANCE = 0.25;

const randomTarget = () => Math.round((20 + Math.random() * 75) * 100) / 100;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const valueToX = (v: number) => AXIS_X0 + v * PX_PER_UNIT;
const xToValue = (x: number) => (x - AXIS_X0) / PX_PER_UNIT;
const rad = (deg: number) => (deg * Math.PI) / 180;

type Phase = 'aiming' | 'flying' | 'result';
type Point = { x: number; y: number };

// Where the stone sits while aiming: pulled back, opposite the launch direction.
const aimPoint = (angle: number, power: number): Point => ({
  x: REST.x - Math.cos(rad(angle)) * power * MAX_PULL,
  y: REST.y + Math.sin(rad(angle)) * power * MAX_PULL,
});

const MISS_LINES = [
  (t: string, v: string) => `${t} dedik, ${v} değil.`,
  (t: string, v: string) => `${v}? Bir robot bile ${t} tuttururdu.`,
  (t: string, v: string) => `Hedef ${t}, sen ${v}. Kuşlar da üzgün.`,
  (t: string, v: string) => `${v} mi? ${t} için biraz daha "insan" ol.`,
];

export default function SlingshotSliderStage({ onPass, onFail, onInteraction }: StageProps) {
  const [target, setTarget] = useState(randomTarget);
  const [phase, setPhase] = useState<Phase>('aiming');
  const [aim, setAim] = useState({ angle: 45, power: 0 });
  const [stone, setStone] = useState<Point>(REST);
  const [landed, setLanded] = useState<{ value: number; x: number } | null>(null);
  const [trail, setTrail] = useState<Point[]>([]);
  const [lastTrail, setLastTrail] = useState<Point[]>([]);
  const [message, setMessage] = useState('');
  const [hit, setHit] = useState(false);
  const [focused, setFocused] = useState(false);
  const [shotsLeft, setShotsLeft] = useState(SHOTS);

  const callbacks = useRef({ onPass, onFail, onInteraction });
  callbacks.current = { onPass, onFail, onInteraction };

  const state = useRef({ phase: 'aiming' as Phase, aim: { angle: 45, power: 0 }, target, attempts: 0, done: false });
  state.current.target = target;
  const startedAt = useRef(performance.now());
  const svgRef = useRef<SVGSVGElement>(null);
  const stoneRef = useRef<SVGGElement>(null);
  const dragging = useRef<number | undefined>(undefined);
  const charge = useRef<{ frame: number; last: number; dir: 1 | -1 } | undefined>(undefined);
  const flight = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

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
  const setAimBoth = (angle: number, power: number) => {
    const next = { angle: clamp(angle, MIN_ANGLE, MAX_ANGLE), power: clamp(power, 0, 1) };
    state.current.aim = next;
    setAim(next);
    setStone(aimPoint(next.angle, next.power));
  };

  const finish = (x: number, path: Point[]) => {
    const s = state.current;
    const value = xToValue(x);
    s.attempts += 1;
    setShotsLeft(SHOTS - s.attempts);
    setPhaseBoth('result');
    setLanded({ value, x });
    setLastTrail(path);
    const tStr = s.target.toFixed(2);
    const vStr = value.toFixed(2);

    if (Math.abs(value - s.target) <= TOLERANCE) {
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

    const miss = MISS_LINES[(s.attempts - 1) % MISS_LINES.length](tStr, vStr);
    if (canPlaySound()) playFailTrombone();

    if (s.attempts >= SHOTS) {
      setMessage(`${miss} Atış hakkın bitti.`);
      // Let the last landing be seen before App swaps in the next challenge.
      timer.current = setTimeout(() => {
        if (s.done) return;
        s.done = true;
        callbacks.current.onFail(`${SHOTS} atışta ${tStr} tutturamadın. Son atış: ${vStr}. Robot nişancılığı.`, 3);
      }, RESULT_PAUSE_MS);
      return;
    }

    const shift = Math.random() < TARGET_SHIFT_CHANCE;
    setMessage(shift ? `${miss} Ayrıca hedef değişti, çünkü öyle istedik.` : miss);

    timer.current = setTimeout(() => {
      if (shift) setTarget(randomTarget());
      setTrail([]);
      setPhaseBoth('aiming');
      // Keep the last angle and power, so the next shot can be a small correction.
      const { angle, power } = state.current.aim;
      setStone(aimPoint(angle, power));
    }, RESULT_PAUSE_MS);
  };

  const launch = () => {
    const s = state.current;
    if (s.phase !== 'aiming' || s.aim.power <= 0) return;
    callbacks.current.onInteraction?.();
    playBoing();
    setMessage('');
    setLanded(null);
    setPhaseBoth('flying');

    const { angle, power } = s.aim;
    let { x, y } = aimPoint(angle, power);
    let vx = Math.cos(rad(angle)) * power * MAX_SPEED;
    let vy = -Math.sin(rad(angle)) * power * MAX_SPEED;
    let rolling = false;
    const path: Point[] = [{ x, y }];
    let sinceSample = 0;
    let acc = 0;
    let last = performance.now();
    const rollDecay = Math.exp(-ROLL_FRICTION * STEP_S);
    const groundY = GROUND_Y - STONE_R;

    const step = (now: number) => {
      acc += Math.min(now - last, 100) / 1000;
      last = now;
      while (acc >= STEP_S) {
        acc -= STEP_S;
        if (rolling) {
          vx *= rollDecay;
        } else {
          vy += GRAVITY * STEP_S;
        }
        x += vx * STEP_S;
        y += vy * STEP_S;

        if (!rolling && y >= groundY && vy > 0) {
          y = groundY;
          vy = -vy * GROUND_BOUNCE;
          vx *= GROUND_GRIP;
          if (Math.abs(vy) < 60) {
            vy = 0;
            rolling = true;
          }
        }
        if (x > WALL_X - STONE_R) {
          x = WALL_X - STONE_R;
          vx = -Math.abs(vx) * WALL_BOUNCE;
        }
        if (x < STONE_R) {
          x = STONE_R;
          vx = Math.abs(vx) * WALL_BOUNCE;
        }

        sinceSample += STEP_S;
        if (sinceSample >= 0.02) {
          sinceSample = 0;
          path.push({ x, y });
        }

        if (rolling && Math.abs(vx) < STOP_SPEED) {
          setStone({ x, y });
          setTrail([...path]);
          finish(x, path);
          return;
        }
      }
      setStone({ x, y });
      setTrail([...path]);
      flight.current = requestAnimationFrame(step);
    };
    flight.current = requestAnimationFrame(step);
  };

  // Pointer: grab the stone, pull back in any direction, let go.
  const toSvg = (clientX: number, clientY: number): Point => {
    const rect = svgRef.current!.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * VIEW_W,
      y: ((clientY - rect.top) / rect.height) * VIEW_H,
    };
  };
  const aimAt = (clientX: number, clientY: number) => {
    const p = toSvg(clientX, clientY);
    const dx = REST.x - p.x; // launch direction is opposite the pull
    const dy = p.y - REST.y;
    const length = Math.hypot(dx, dy);
    if (length < 1) return setAimBoth(state.current.aim.angle, 0);
    setAimBoth((Math.atan2(dy, dx) * 180) / Math.PI, length / MAX_PULL);
  };
  const onPointerDown = (e: PointerEvent<SVGGElement>) => {
    if (state.current.phase !== 'aiming') return;
    e.preventDefault();
    stoneRef.current?.focus();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    dragging.current = e.pointerId;
  };
  const onPointerMove = (e: PointerEvent<SVGGElement>) => {
    if (dragging.current !== e.pointerId) return;
    aimAt(e.clientX, e.clientY);
  };
  const onPointerUp = (e: PointerEvent<SVGGElement>) => {
    if (dragging.current !== e.pointerId) return;
    dragging.current = undefined;
    launch();
  };

  // Keyboard: ↑/↓ angle, ←/→ power (Shift for big steps), hold Space/Enter to charge, release to fire.
  const stopCharge = () => {
    if (!charge.current) return false;
    cancelAnimationFrame(charge.current.frame);
    charge.current = undefined;
    return true;
  };
  const onKeyDown = (e: KeyboardEvent<SVGGElement>) => {
    if (state.current.phase !== 'aiming') return;
    const { angle, power } = state.current.aim;
    const big = e.shiftKey;
    const moves: Record<string, () => void> = {
      ArrowUp: () => setAimBoth(angle + (big ? 5 : 0.5), power),
      ArrowDown: () => setAimBoth(angle - (big ? 5 : 0.5), power),
      ArrowLeft: () => setAimBoth(angle, power + (big ? 0.01 : 0.001)),
      ArrowRight: () => setAimBoth(angle, power - (big ? 0.01 : 0.001)),
    };
    if (moves[e.key]) {
      e.preventDefault();
      moves[e.key]();
      playTick();
      return;
    }
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    if (e.repeat || charge.current) return;
    const c = { frame: 0, last: performance.now(), dir: 1 as 1 | -1 };
    charge.current = c;
    const tick = (now: number) => {
      const dt = Math.min(now - c.last, 100) / 1000;
      c.last = now;
      let p = state.current.aim.power + c.dir * CHARGE_PER_S * dt;
      if (p >= 1) {
        p = 1;
        c.dir = -1;
      } else if (p <= 0) {
        p = 0;
        c.dir = 1;
      }
      setAimBoth(state.current.aim.angle, p);
      c.frame = requestAnimationFrame(tick);
    };
    c.frame = requestAnimationFrame(tick);
  };
  const onKeyUp = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    if (stopCharge()) launch();
  };

  // Drawing
  const targetX = valueToX(target);
  const toleranceW = TOLERANCE * 2 * PX_PER_UNIT;
  const forkLeft = { x: FORK_X - 14, y: REST.y - 40 };
  const forkRight = { x: FORK_X + 14, y: REST.y - 40 };
  const showBands = phase === 'aiming';
  const toPolyline = (points: Point[]) => points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <section className="flex w-full max-w-[860px] flex-col items-center gap-3 rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm">
      <div className="flex items-center gap-2 text-gray-500">
        <Crosshair className="size-5" aria-hidden="true" />
        <span className="text-sm font-medium uppercase tracking-wide">Hassas Motor Beceri Testi</span>
      </div>
      <h2 className="text-xl font-semibold">
        Taşı sapanla geriye çekip fırlatın, tam olarak{' '}
        <span className="font-mono text-red-600 tabular-nums">{target.toFixed(2)}</span> noktasına düşürün.
      </h2>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className="block h-auto w-full touch-none select-none overflow-hidden rounded-xl bg-sky-50"
      >
        {/* ground and value axis */}
        <rect x="0" y={GROUND_Y} width={VIEW_W} height={VIEW_H - GROUND_Y} fill="#bbf7d0" aria-hidden="true" />
        <line x1="0" y1={GROUND_Y} x2={VIEW_W} y2={GROUND_Y} stroke="#16a34a" strokeWidth="3" aria-hidden="true" />
        {Array.from({ length: 11 }, (_, i) => (
          <g key={i} aria-hidden="true">
            <line x1={valueToX(i * 10)} y1={GROUND_Y} x2={valueToX(i * 10)} y2={GROUND_Y + 8} stroke="#15803d" strokeWidth="2" />
            <text x={valueToX(i * 10)} y={GROUND_Y + 24} textAnchor="middle" fontSize="13" fill="#166534" fontFamily="ui-monospace, monospace">
              {i * 10}
            </text>
          </g>
        ))}
        <rect x={WALL_X} y="0" width="10" height={GROUND_Y} fill="#78716c" aria-hidden="true" />

        {/* target zone */}
        <g aria-hidden="true">
          <rect x={targetX - toleranceW / 2} y={GROUND_Y - 6} width={toleranceW} height="12" fill="#ef4444" opacity="0.35" />
          <line x1={targetX} y1={GROUND_Y - 46} x2={targetX} y2={GROUND_Y} stroke="#dc2626" strokeWidth="2" />
          <path d={`M ${targetX} ${GROUND_Y - 46} l 22 7 l -22 7 z`} fill="#dc2626" />
          <text x={targetX} y={GROUND_Y - 52} textAnchor="middle" fontSize="14" fontWeight="700" fill="#dc2626" fontFamily="ui-monospace, monospace">
            {target.toFixed(2)}
          </text>
        </g>

        {/* the previous and current flight paths */}
        {lastTrail.length > 1 && phase === 'aiming' && (
          <polyline points={toPolyline(lastTrail)} fill="none" stroke="#94a3b8" strokeWidth="2" strokeDasharray="2 6" strokeLinecap="round" aria-hidden="true" />
        )}
        {trail.length > 1 && (
          <polyline points={toPolyline(trail)} fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="2 6" strokeLinecap="round" aria-hidden="true" />
        )}
        {landed !== null && (
          <text x={clamp(landed.x, 40, VIEW_W - 40)} y={GROUND_Y + 44} textAnchor="middle" fontSize="13" fontWeight="700" fill={hit ? '#15803d' : '#b91c1c'} fontFamily="ui-monospace, monospace" aria-hidden="true">
            {landed.value.toFixed(2)}
          </text>
        )}

        {/* slingshot: post, back band */}
        <g aria-hidden="true" pointerEvents="none">
          <path
            d={`M ${FORK_X} ${GROUND_Y} L ${FORK_X} ${REST.y + 10} L ${forkLeft.x} ${forkLeft.y} M ${FORK_X} ${REST.y + 10} L ${forkRight.x} ${forkRight.y}`}
            stroke="#92400e"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          {showBands && <line x1={forkLeft.x} y1={forkLeft.y} x2={stone.x} y2={stone.y} stroke="#7c2d12" strokeWidth="4" />}
        </g>

        {/* the stone (focusable control) */}
        <g
          ref={stoneRef}
          tabIndex={0}
          role="slider"
          aria-label="Sapan. Yukarı ve aşağı oklarla açıyı, sol ve sağ oklarla gücü ayarlayın; Boşluk veya Enter'ı basılı tutup bırakarak fırlatın."
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(aim.power * 1000) / 10}
          aria-valuetext={`Açı ${aim.angle.toFixed(1)} derece, güç yüzde ${(aim.power * 100).toFixed(1)}`}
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
          <circle cx={stone.x} cy={stone.y} r="26" fill="transparent" />
          {focused && <circle cx={stone.x} cy={stone.y} r="17" fill="none" stroke="#2563eb" strokeWidth="3" />}
          <circle cx={stone.x} cy={stone.y} r={STONE_R} fill={hit ? '#16a34a' : '#374151'} stroke="#111827" strokeWidth="2" />
          <circle cx={stone.x - 3} cy={stone.y - 3} r="3" fill="#ffffff" opacity="0.5" pointerEvents="none" />
        </g>

        {/* front band, over the stone */}
        {showBands && (
          <line x1={forkRight.x} y1={forkRight.y} x2={stone.x} y2={stone.y} stroke="#9a3412" strokeWidth="4" aria-hidden="true" pointerEvents="none" />
        )}
      </svg>

      <div className="flex flex-wrap justify-center gap-x-8 gap-y-1 font-mono text-sm tabular-nums text-gray-600">
        <span>Açı: {aim.angle.toFixed(1)}°</span>
        <span>Güç: %{(aim.power * 100).toFixed(1)}</span>
        <span>Düşen: {landed === null ? '—' : landed.value.toFixed(2)}</span>
        <span>Hedef: {target.toFixed(2)} ± {TOLERANCE}</span>
        <span className={cn(shotsLeft === 1 && 'font-bold text-red-600')}>Kalan atış: {shotsLeft}/{SHOTS}</span>
      </div>

      <p
        className={cn('min-h-6 text-sm', hit ? 'font-semibold text-green-700' : 'text-red-600')}
        role="status"
        aria-live="polite"
      >
        {message}
      </p>

      <p className="text-xs text-gray-400">
        Fare: taşı tutup geriye ve aşağıya çekin, bırakın. Klavye: taşa odaklanın, ↑/↓ açı, ←/→ güç (Shift ile hızlı), Boşluk'u basılı tutup bırakın.
      </p>
    </section>
  );
}
