import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SettingsContent } from './SettingsContent';
import { SettingsTabs } from './SettingsTabs';

export function SettingsModal() {
  const { settingsOpen, closeSettings, appInfo } = useApp();
  const reduceMotion = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!settingsOpen) {
      return;
    }

    const previousFocus = document.activeElement as HTMLElement | null;
    const focusTimeout = window.setTimeout(() => closeButtonRef.current?.focus(), 30);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeSettings();
        return;
      }

      if (event.key !== 'Tab' || !panelRef.current) {
        return;
      }

      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex="0"]',
        ),
      );
      if (focusable.length === 0) {
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimeout);
      document.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus();
    };
  }, [settingsOpen, closeSettings]);

  return (
    <AnimatePresence>
      {settingsOpen ? (
        <motion.div
          className="settings-backdrop"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.22 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeSettings();
            }
          }}
        >
          <motion.div
            ref={panelRef}
            className="settings-panel settings-panel-glass"
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-dialog-title"
            initial={
              reduceMotion
                ? false
                : { opacity: 0, scale: 0.965, y: 14, transformOrigin: '88% 8%' }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, scale: 0.98, y: 8 }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : { type: 'spring', stiffness: 300, damping: 30, mass: 0.9 }
            }
          >
            <header className="settings-header">
              <div>
                <h2 id="settings-dialog-title">Settings</h2>
                <p>Make Nyxa yours.</p>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                className="icon-button"
                aria-label="Close settings"
                onClick={closeSettings}
              >
                <X size={17} strokeWidth={1.7} />
              </button>
            </header>

            <div className="settings-body">
              <SettingsTabs />
              <SettingsContent />
            </div>

            <footer className="settings-footer">
              <span>
                <Check size={13} strokeWidth={2} />
                Changes save automatically
              </span>
              <span className="settings-footer-version">Nyxa {appInfo.version}</span>
            </footer>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
