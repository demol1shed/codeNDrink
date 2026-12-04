import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

export interface ToastMessage {
  id: number; // a new id shows the toast again, even with the same text
  text: string;
}

const TOAST_MS = 3500;

export default function Toast({ toast }: { toast: ToastMessage | null }) {
  const [hiddenId, setHiddenId] = useState<number>();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setHiddenId(toast.id), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    // The live region stays mounted so screen readers announce new messages.
    <div role="status" aria-live="polite" className="pointer-events-none fixed top-16 right-4 z-40 w-72">
      <AnimatePresence>
        {toast && toast.id !== hiddenId && (
          <motion.p
            key={toast.id}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 40 }}
            className="mb-2 rounded-lg bg-red-600 p-3 text-sm font-medium text-white shadow-lg"
          >
            {toast.text}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
