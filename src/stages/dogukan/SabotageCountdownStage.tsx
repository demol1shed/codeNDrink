import { useEffect, useRef, useState } from 'react';
import { Hourglass } from 'lucide-react';
import type { StageProps } from '../../types/captcha';
import { playFailTrombone, playSuccess, playTick } from '../../utils/audio';
import { cn } from '../../utils/cn';
import { canPlaySound, shuffle } from './shared';

const START_SECONDS = 10;
const QUIET_MS = 2000; // the last input must be at least this old when the timer hits zero
const MAX_SPEED = 25;
const SPEED_DECAY_MS = 1200; // extra speed halves roughly every 0.8 s without input
const MAX_FRAME_MS = 100; // a background tab must not skip the countdown in one frame

const FAKE_BUTTON_LABELS = ['Hemen Doğrula', 'Hızlandır', 'Beklemek İstemiyorum', 'Atla →'];

const TAUNTS = [
  'Fareye dokunma dedik.',
  'Her hareketin saati hızlandırıyor. Bilerek mi yapıyorsun?',
  'Bir insan bu kadar kıpır kıpır olmaz.',
  'Sabır, insanlığın 1 numaralı belirtisidir.',
  'Klavyeyi bırak. Yavaşça. Ellerini görebileceğim yere koy.',
  'Robotlar beklemeyi sevmez. Sen de sevmiyor gibisin.',
];

const FAIL_REASONS = [
  'Süreyi hızlandırarak bitirdin. Sabırsız robot tespit edildi.',
  'Saat sıfırlandı çünkü elin rahat durmadı.',
  'Bekle dedik, koş demedik. Baştan.',
];

export default function SabotageCountdownStage({ onPass, onFail, onInteraction }: StageProps) {
  const [remaining, setRemaining] = useState(START_SECONDS);
  const [speed, setSpeed] = useState(1);
  const [taunt, setTaunt] = useState('');
  const [failReason, setFailReason] = useState('');
  const [fails, setFails] = useState(0);
  const [fakeLabel] = useState(() => FAKE_BUTTON_LABELS[Math.floor(Math.random() * FAKE_BUTTON_LABELS.length)]);

  // onPass/onFail get new references on every App render: keep them in refs (SPEC Faz 0).
  const callbacks = useRef({ onPass, onFail, onInteraction });
  callbacks.current = { onPass, onFail, onInteraction };

  const sim = useRef({ remaining: START_SECONDS, speed: 1, lastInputAt: 0, fails: 0, done: false });
  const taunts = useRef(shuffle(TAUNTS));
  const tauntIndex = useRef(0);
  const startedAt = useRef(0);

  useEffect(() => {
    const s = sim.current;
    startedAt.current = performance.now();
    s.lastInputAt = -Infinity; // waiting from the very start counts as quiet

    const nextTaunt = () => {
      setTaunt(taunts.current[tauntIndex.current % taunts.current.length]);
      tauntIndex.current += 1;
    };

    const boost = (amount: number, multiplier = 1) => {
      if (s.done) return;
      s.speed = Math.min(MAX_SPEED, s.speed * multiplier + amount);
      s.lastInputAt = performance.now();
    };

    let lastPointer: { x: number; y: number } | undefined;
    const onPointerMove = (e: PointerEvent) => {
      const prev = lastPointer;
      lastPointer = { x: e.clientX, y: e.clientY };
      if (!prev) return;
      const distance = Math.hypot(e.clientX - prev.x, e.clientY - prev.y);
      if (distance > 0) boost(Math.min(distance, 60) * 0.006);
    };
    const onPress = () => {
      boost(0.5, 1.3);
      nextTaunt();
      callbacks.current.onInteraction?.();
      // Clicks and key presses are user gestures, so audio may start here.
      playTick();
    };
    const onWheel = () => boost(0.3, 1.1);

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerdown', onPress);
    window.addEventListener('keydown', onPress);
    window.addEventListener('wheel', onWheel, { passive: true });

    let frame = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(now - last, MAX_FRAME_MS);
      last = now;

      if (!s.done) {
        s.speed = 1 + (s.speed - 1) * Math.exp(-dt / SPEED_DECAY_MS);
        s.remaining = Math.max(0, s.remaining - (dt / 1000) * s.speed);

        if (s.remaining === 0) {
          if (now - s.lastInputAt >= QUIET_MS) {
            s.done = true;
            if (canPlaySound()) playSuccess();
            callbacks.current.onPass({
              attempts: s.fails + 1,
              timeSpentMs: Math.round(now - startedAt.current),
            });
          } else {
            s.fails += 1;
            setFails(s.fails);
            const reason = FAIL_REASONS[(s.fails - 1) % FAIL_REASONS.length];
            setFailReason(reason);
            setTaunt('');
            if (canPlaySound()) playFailTrombone();
            callbacks.current.onFail(reason, 5);
            s.remaining = START_SECONDS;
            s.speed = 1;
          }
        }

        setRemaining(s.remaining);
        setSpeed(s.speed);
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPress);
      window.removeEventListener('keydown', onPress);
      window.removeEventListener('wheel', onWheel);
    };
  }, []);

  const progress = remaining / START_SECONDS;
  const hot = speed > 3;
  const wholeSeconds = Math.ceil(remaining);

  return (
    <section className="flex w-full max-w-xl flex-col items-center gap-5 rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
      <div className="flex items-center gap-2 text-gray-500">
        <Hourglass className="size-5" aria-hidden="true" />
        <span className="text-sm font-medium uppercase tracking-wide">İnsanlık Doğrulaması</span>
      </div>

      <h2 className="text-xl font-semibold">
        Doğrulama {START_SECONDS} saniye içinde otomatik olarak tamamlanacaktır.
      </h2>

      <p
        className={cn(
          'font-mono text-7xl font-bold tabular-nums transition-colors',
          hot ? 'text-red-600' : 'text-gray-900',
        )}
        aria-hidden="true"
      >
        {remaining.toFixed(2)}
      </p>
      {/* Screen readers get whole seconds only, not 60 updates a second. */}
      <p className="sr-only" aria-live="polite">
        {wholeSeconds} saniye kaldı
      </p>

      <div className="h-3 w-full overflow-hidden rounded-full bg-gray-200" aria-hidden="true">
        <div
          className={cn('h-full rounded-full', hot ? 'bg-red-500' : 'bg-blue-600')}
          style={{ width: `${progress * 100}%` }}
        />
      </div>

      <p className={cn('font-mono text-sm', hot ? 'font-bold text-red-600' : 'text-gray-500')}>
        Zaman akış hızı: ×{speed.toFixed(2)}
      </p>

      <button
        type="button"
        className="rounded-lg bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        {fakeLabel}
      </button>

      <div className="flex min-h-12 flex-col gap-1" role="status" aria-live="polite">
        {failReason && (
          <p className="text-sm font-semibold text-red-600">
            {failReason} (×{fails})
          </p>
        )}
        <p className="text-sm text-orange-600">{taunt}</p>
      </div>

      {fails > 0 && (
        <p className="text-xs text-gray-400">İpucu: insanlar bekleyebilir. Robotlar bekleyemez.</p>
      )}
    </section>
  );
}
