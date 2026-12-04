import { motion, useReducedMotion } from 'motion/react';
import { useRef, useState } from 'react';
import type { StageProps } from '../../types/captcha';
import { playFailTrombone, playSuccess } from '../../utils/audio';

// One of these sentences loses its final period to the real "I am human" button.
const POLICY = [
  'Bu siteyi kullanarak robot olduğunuzu peşinen kabul etmiş sayılırsınız',
  'Verileriniz, onları hiç okumayacak bir tost makinesi tarafından titizlikle saklanır',
  'Çerezlerimiz glutensizdir ancak insanlık içerip içermediği garanti edilmez',
  'Fare hareketleriniz, ne kadar kararsız olduğunuzu ölçmek amacıyla yargılanabilir',
  'İtirazlarınızı mesai saatleri dışında, ikili sayı sisteminde iletebilirsiniz',
  'İşbu metni sonuna kadar okuyan kullanıcıların davranışı şüpheli kabul edilir',
  'Noktalama işaretlerimizin tamamı yasal olarak bağlayıcıdır',
];

export default function ReversePsychologyStage({ onPass, onFail, onInteraction }: StageProps) {
  const [secretIndex] = useState(() => Math.floor(Math.random() * POLICY.length));
  const startedAt = useRef(Date.now());
  const reducedMotion = useReducedMotion();

  const confess = () => {
    onInteraction?.();
    playFailTrombone();
    onFail('İtirafınız kaydedildi. Dürüst bir robotsunuz.', 15);
  };

  const proveHuman = () => {
    onInteraction?.();
    playSuccess();
    onPass({ attempts: 1, timeSpentMs: Date.now() - startedAt.current });
  };

  return (
    <section className="flex w-[80vw] flex-col items-center gap-3">
      <h2 className="text-center text-xl font-semibold">Lütfen kimliğinizi doğrulayın</h2>
      <motion.button
        type="button"
        onClick={confess}
        // Kept well under 3 flashes per second (photosensitivity).
        animate={reducedMotion ? undefined : { opacity: [1, 0.55, 1] }}
        transition={{ duration: 1, repeat: Infinity }}
        className="h-[55vh] w-full rounded-3xl bg-red-600 text-6xl font-black text-white shadow-2xl focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
      >
        EVET, BEN BİR ROBOTUM
      </motion.button>
      <p className="max-w-md text-justify text-[6pt] leading-relaxed text-gray-500">
        <strong>Gizlilik Politikası: </strong>
        {POLICY.map((sentence, i) => (
          <span key={sentence}>
            {sentence}
            {i === secretIndex ? (
              // Looks like any other period, but stays a real, keyboard-reachable button.
              <button
                type="button"
                onClick={proveHuman}
                aria-label="İnsanım"
                title="İnsanım"
                className="cursor-pointer px-px focus-visible:outline-2 focus-visible:outline-blue-700"
              >
                .
              </button>
            ) : (
              '.'
            )}{' '}
          </span>
        ))}
      </p>
    </section>
  );
}
