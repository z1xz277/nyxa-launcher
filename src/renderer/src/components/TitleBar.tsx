import { Minus, Settings2, Square, X } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { useApp } from '../context/AppContext';

export function TitleBar() {
  const { openSettings, settingsOpen } = useApp();
  const reduceMotion = useReducedMotion();

  return (
    <header className="title-bar">
      <div className="title-bar-brand" aria-label="Nyxa">
        <span className="title-bar-name">Nyxa</span>
        <span className="title-bar-tagline">Launch cleaner. Run smoother.</span>
      </div>

      <div className="title-bar-actions">
        <motion.button
          type="button"
          className="settings-trigger"
          onClick={() => openSettings('general')}
          whileTap={reduceMotion ? undefined : { scale: 0.97 }}
          aria-expanded={settingsOpen}
          aria-label="Open settings"
        >
          <motion.span
            animate={settingsOpen && !reduceMotion ? { rotate: 90 } : { rotate: 0 }}
            className="settings-trigger-icon"
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          >
            <Settings2 size={16} strokeWidth={1.7} />
          </motion.span>
          <span>Settings</span>
        </motion.button>

        <div className="window-controls">
          <button type="button" aria-label="Minimize window" onClick={() => window.nyxa?.minimizeWindow()}>
            <Minus size={15} strokeWidth={1.6} />
          </button>
          <button
            type="button"
            aria-label="Maximize or restore window"
            onClick={() => window.nyxa?.toggleMaximizeWindow()}
          >
            <Square size={12} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            className="window-close"
            aria-label="Close window"
            onClick={() => window.nyxa?.closeWindow()}
          >
            <X size={15} strokeWidth={1.6} />
          </button>
        </div>
      </div>
    </header>
  );
}
