import { Cpu, Gauge, SlidersHorizontal } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { getTargetName } from '../../../shared/launch';
import { useApp } from '../context/AppContext';
import { GlassPanel } from './GlassPanel';
import { LaunchButton } from './LaunchButton';

const MotionGlassPanel = motion.create(GlassPanel);

const fpsLabels = {
  default: 'Default FPS',
  balanced: 'Balanced',
  performance: 'Performance',
  max: 'Max FPS',
};

const priorityLabels = {
  normal: 'Normal priority',
  'above-normal': 'Above normal',
  high: 'High priority',
};

export function Hero() {
  const { settings, status, openSettings } = useApp();
  const reduceMotion = useReducedMotion();
  const hasExecutable = Boolean(settings.executablePath);
  const targetName = getTargetName(settings.executablePath);
  const statusLabel =
    status.state === 'launching'
      ? 'Launching'
      : status.state === 'running'
        ? 'Running'
        : status.state === 'error'
          ? 'Needs attention'
          : hasExecutable
            ? 'Ready to launch'
            : 'Ready to set up';

  return (
    <MotionGlassPanel
      className="hero"
      initial={reduceMotion ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1], delay: 0.08 }}
      aria-labelledby="hero-title"
    >
      <div className="hero-content">
        <div className="hero-signal" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="hero-status-row">
          <div className={`hero-status hero-status-${status.state}`}>
            <span className="status-dot" aria-hidden="true" />
            <span>{statusLabel}</span>
          </div>
          <span className="hero-profile-label">Personal launch profile</span>
        </div>

        <h1 id="hero-title">{targetName}</h1>
        <p className="hero-tagline">Launch cleaner. Run smoother.</p>
        <p className="hero-copy">
          {hasExecutable
            ? 'Your app, your settings. Nyxa starts it with the arguments and working directory you saved.'
            : 'Choose a game or app, shape the launch, and keep everything one quiet click away.'}
        </p>

        <div className="hero-actions">
          <LaunchButton />
          <button type="button" className="secondary-action" onClick={() => openSettings('launch')}>
            <SlidersHorizontal size={16} strokeWidth={1.7} />
            Launch settings
          </button>
        </div>

        <div className="hero-preferences" aria-label="Saved launch preferences">
          <span className="preference-chip">
            <Gauge size={14} strokeWidth={1.7} />
            {fpsLabels[settings.fpsPreset]}
          </span>
          <span className="preference-chip">
            <Cpu size={14} strokeWidth={1.7} />
            {priorityLabels[settings.processPriority]}
          </span>
          <span className="preference-chip preference-chip-muted">
            {settings.verifyPathBeforeLaunch ? 'Path verified before launch' : 'Path verification off'}
          </span>
        </div>
      </div>
    </MotionGlassPanel>
  );
}
