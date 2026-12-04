import { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}

export function Toggle({ checked, onChange, label, description, disabled }: ToggleProps) {
  const labelId = useId();
  const descriptionId = useId();
  const reduceMotion = useReducedMotion();

  return (
    <div className={`setting-row ${disabled ? 'is-disabled' : ''}`}>
      <div className="setting-row-copy">
        <div id={labelId} className="setting-label">
          {label}
        </div>
        {description ? (
          <p id={descriptionId} className="setting-description">
            {description}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={description ? descriptionId : undefined}
        disabled={disabled}
        className={`toggle ${checked ? 'is-on' : ''}`}
        onClick={() => onChange(!checked)}
      >
        <motion.span
          className="toggle-knob"
          animate={{ x: checked ? 18 : 0 }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 520, damping: 34, mass: 0.7 }
          }
        />
      </button>
    </div>
  );
}
