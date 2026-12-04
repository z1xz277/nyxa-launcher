import { FolderOpen, LoaderCircle, Play, Rocket } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { useApp } from '../context/AppContext';

export function LaunchButton() {
  const { settings, status, launch } = useApp();
  const reduceMotion = useReducedMotion();
  const hasExecutable = Boolean(settings.executablePath);
  const isLaunching = status.state === 'launching';
  const isRunning = status.state === 'running';

  const label = isLaunching
    ? 'Launching…'
    : isRunning
      ? 'Running'
      : hasExecutable
        ? 'Launch game'
        : 'Choose app';

  return (
    <motion.button
      type="button"
      className="launch-button launch-button-glass"
      onClick={() => void launch()}
      disabled={isLaunching || isRunning}
      whileHover={reduceMotion || isLaunching || isRunning ? undefined : { scale: 1.012, y: -1 }}
      whileTap={reduceMotion || isLaunching || isRunning ? undefined : { scale: 0.985 }}
      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
    >
      <span className="launch-button-icon">
        {isLaunching ? (
          <LoaderCircle className={reduceMotion ? '' : 'spin'} size={19} strokeWidth={1.9} />
        ) : isRunning ? (
          <Rocket size={19} strokeWidth={1.8} />
        ) : hasExecutable ? (
          <Play size={18} fill="currentColor" strokeWidth={1.2} />
        ) : (
          <FolderOpen size={19} strokeWidth={1.8} />
        )}
      </span>
      <span>{label}</span>
      <span className="launch-button-key" aria-hidden="true">
        ↵
      </span>
    </motion.button>
  );
}
