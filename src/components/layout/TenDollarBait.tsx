import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { playFailTrombone } from '../../utils/audio';
import Modal from './Modal';

// A joke only: never add card or payment inputs here.
const REJECTIONS = [
  'Kart reddedildi: Botlara taksit yapmıyoruz.',
  'Ödeme alınamadı: 10 dolarınız yeterince insani değil.',
  'Bankanız arandı. Onlar da robot olduğunuzu düşünüyor.',
  'İşlem iptal: Bir insan bu butona asla basmazdı.',
];

export default function TenDollarBait() {
  const [clicks, setClicks] = useState(0);
  const [open, setOpen] = useState(false);
  const reducedMotion = useReducedMotion();

  const handleClick = () => {
    playFailTrombone();
    setClicks((count) => count + 1);
    setOpen(true);
  };

  return (
    <>
      <motion.button
        type="button"
        onClick={handleClick}
        // Kept well under 3 flashes per second (photosensitivity).
        animate={
          reducedMotion
            ? undefined
            : { scale: [1, 1.04, 1], backgroundColor: ['#facc15', '#f43f5e', '#facc15'] }
        }
        transition={{ duration: 0.9, repeat: Infinity }}
        className="w-full shrink-0 bg-yellow-400 py-3 text-2xl font-black tracking-wide text-black uppercase focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-blue-700"
      >
        💸 Sadece 10$ Ver, Direkt İnsan Ol! 💸
      </motion.button>
      <Modal open={open} title="Ödeme başarısız" onClose={() => setOpen(false)}>
        <p>{REJECTIONS[(clicks - 1 + REJECTIONS.length) % REJECTIONS.length]}</p>
        {/* Plain text on purpose: the competition rules forbid relying on external links. */}
        <p className="mt-3 text-sm text-gray-600">
          10$ yerine takip kabul ediyoruz. Instagram: <strong className="select-all">vantaforge.studios</strong>
        </p>
      </Modal>
    </>
  );
}
