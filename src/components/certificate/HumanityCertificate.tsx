import { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { motion } from 'motion/react';
import { RotateCcw } from 'lucide-react';
import type { CertificateProps } from '../../types/captcha';
import { playFailTrombone, playSuccess } from '../../utils/audio';
import { canPlaySound } from '../../stages/dogukan/shared';

// The bar is always just out of reach: the CAPTCHA can never be passed (SPEC §0).
const REQUIRED_PERCENT = 99.9;
const MAX_SHOWN_PERCENT = 97.9;
const STAMP_DELAY_S = 1.4;

const REJECTIONS = [
  'Yazıcı sizi robot sandı ve kâğıt sıkıştırdı.',
  'Sertifika mürekkebi insan DNA\'sı gerektiriyor. Sizinki şüpheli.',
  'Noter onayı bekleniyor. Noter de bir robot.',
  'İmza yetkilisi şu an başka bir CAPTCHA\'yı çözmekle meşgul.',
  'Sertifika basıldı, ama 10$ ödemediğiniz için geri alındı.',
  'Hesaplama hatası yok. Siz hatasınız.',
  'Kâğıt tükendi. Ağaçlar da sizi robot sanıyor.',
];

const NERVE_LEVELS: { maxAttempts: number; label: string; emoji: string }[] = [
  { maxAttempts: 2, label: 'Zen Ustası', emoji: '🧘' },
  { maxAttempts: 7, label: 'Hafif Gergin', emoji: '😬' },
  { maxAttempts: 15, label: 'Masaya Vurma Eşiği', emoji: '😤' },
  { maxAttempts: 30, label: 'Klavye Fırlatma Eşiği', emoji: '🤬' },
  { maxAttempts: Infinity, label: 'Ekranla Kavga Ediyor', emoji: '💥' },
];

const pick = <T,>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)];

function humanityPercent(suspicionScore: number, totalAttempts: number, elapsedMs: number) {
  const minutes = elapsedMs / 60000;
  const raw =
    100 - suspicionScore * 0.55 - Math.min(totalAttempts, 40) * 0.6 - Math.min(minutes, 20) * 0.4 + (Math.random() * 6 - 3);
  return Math.min(MAX_SHOWN_PERCENT, Math.max(0.1, Math.round(raw * 10) / 10));
}

function formatDuration(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return minutes > 0 ? `${minutes} dk ${seconds} sn` : `${seconds} sn`;
}

export default function HumanityCertificate({ elapsedMs, totalAttempts, suspicionScore, onRestart }: CertificateProps) {
  // Everything random is fixed per showing, so it does not flicker on re-render.
  const [percent] = useState(() => humanityPercent(suspicionScore, totalAttempts, elapsedMs));
  const [rejection] = useState(() => pick(REJECTIONS));
  const [serial] = useState(() => `RBT-${Math.floor(1000 + Math.random() * 9000)}-${pick(['A', 'B', 'X', 'Ω'])}`);
  const nerve = NERVE_LEVELS.find((level) => totalAttempts <= level.maxAttempts) ?? NERVE_LEVELS[NERVE_LEVELS.length - 1];
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // The competition server runs no Web Workers: always useWorker: false (SPEC Faz 0).
    const fire = confetti.create(canvas, { resize: true, useWorker: false, disableForReducedMotion: true });
    fire({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
    const side = setTimeout(() => {
      fire({ particleCount: 60, angle: 60, spread: 55, origin: { x: 0, y: 0.7 } });
      fire({ particleCount: 60, angle: 120, spread: 55, origin: { x: 1, y: 0.7 } });
    }, 300);
    if (canPlaySound()) playSuccess();
    const sad = setTimeout(() => {
      if (canPlaySound()) playFailTrombone();
    }, STAMP_DELAY_S * 1000);

    return () => {
      clearTimeout(side);
      clearTimeout(sad);
      fire.reset();
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-50 h-full w-full" aria-hidden="true" />

      <motion.section
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="relative w-full max-w-2xl overflow-hidden rounded-xl border-[6px] border-double border-amber-700 bg-amber-50 px-10 py-7 text-center text-stone-800 shadow-xl"
        aria-labelledby="certificate-title"
      >
        <p className="font-mono text-xs tracking-widest text-stone-500">BELGE NO: {serial}</p>
        <h2 id="certificate-title" className="mt-1 font-serif text-3xl font-bold tracking-wide text-amber-900">
          İnsanlık Sertifikası
        </h2>
        <p className="mt-1 font-serif italic text-stone-600">Sayın İnsan Adayı,</p>
        <p className="mx-auto mt-2 max-w-md text-sm">
          Yaptığınız testler sonucunda insan olma ihtimaliniz aşağıdaki gibi hesaplanmıştır.
        </p>

        <div className="mt-4 flex items-end justify-center gap-6">
          <div>
            <p className="text-xs uppercase tracking-wide text-stone-500">İnsanlık oranınız</p>
            <p className="font-mono text-5xl font-bold tabular-nums text-amber-900">%{percent.toFixed(1)}</p>
          </div>
          <div className="pb-1 text-left">
            <p className="text-xs uppercase tracking-wide text-stone-500">Gereken</p>
            <p className="font-mono text-xl font-semibold tabular-nums text-stone-500">%{REQUIRED_PERCENT}</p>
          </div>
        </div>

        <dl className="mx-auto mt-4 grid max-w-lg grid-cols-3 gap-3 text-sm">
          <div className="rounded-lg bg-white/70 p-2">
            <dt className="text-xs text-stone-500">Harcanan ömür</dt>
            <dd className="font-mono font-semibold tabular-nums">{formatDuration(elapsedMs)}</dd>
          </div>
          <div className="rounded-lg bg-white/70 p-2">
            <dt className="text-xs text-stone-500">Başarısız deneme</dt>
            <dd className="font-mono font-semibold tabular-nums">{totalAttempts}</dd>
          </div>
          <div className="rounded-lg bg-white/70 p-2">
            <dt className="text-xs text-stone-500">Sinir seviyesi</dt>
            <dd className="font-semibold">
              <span aria-hidden="true">{nerve.emoji}</span> {nerve.label}
            </dd>
          </div>
        </dl>

        <div className="mt-5 flex items-end justify-between px-4 text-left">
          <div>
            <p className="font-serif text-lg italic text-stone-700">R. Obotoğlu</p>
            <p className="border-t border-stone-400 pt-0.5 text-xs text-stone-500">Baş Doğrulama Yetkilisi</p>
          </div>
          <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
            <circle cx="32" cy="32" r="28" fill="#b45309" opacity="0.85" />
            <circle cx="32" cy="32" r="22" fill="none" stroke="#fef3c7" strokeWidth="2" strokeDasharray="3 3" />
            <text x="32" y="37" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fef3c7">
              %{Math.floor(percent)}
            </text>
          </svg>
        </div>

        {/* The rubber stamp lands after the confetti: it never gets printed. */}
        <motion.div
          initial={{ opacity: 0, scale: 3, rotate: -30 }}
          animate={{ opacity: 1, scale: 1, rotate: -14 }}
          transition={{ delay: STAMP_DELAY_S, type: 'spring', stiffness: 400, damping: 18 }}
          className="pointer-events-none absolute inset-x-0 top-[60%] flex justify-center"
          aria-hidden="true"
        >
          <span className="rounded-md border-4 border-red-600 bg-red-50/60 px-4 py-1 font-mono text-3xl font-black tracking-widest text-red-600">
            BASILAMADI
          </span>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: STAMP_DELAY_S + 0.3 }}
          className="mt-4 text-sm font-semibold text-red-700"
          role="status"
        >
          Sertifika basılamadı: {rejection}
        </motion.p>

        <button
          type="button"
          autoFocus
          onClick={onRestart}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-amber-800 px-5 py-2 font-medium text-white hover:bg-amber-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-800"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          Tekrar Kanıtla
        </button>
      </motion.section>
    </>
  );
}
