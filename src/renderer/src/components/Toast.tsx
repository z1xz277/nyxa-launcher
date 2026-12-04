import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function Toast() {
  const { notice } = useApp();
  const reduceMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {notice ? (
        <motion.div
          key={notice.id}
          className={`toast toast-${notice.tone}`}
          initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: 8, scale: 0.98 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          role="status"
        >
          <span className="toast-icon">
            {notice.tone === 'error' ? <X size={14} /> : <Check size={14} />}
          </span>
          <span>{notice.message}</span>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
