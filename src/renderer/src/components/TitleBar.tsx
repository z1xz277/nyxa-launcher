import { Minus, Square, X } from 'lucide-react';
import { LogoMark } from './LogoMark';

export function TitleBar() {
  return (
    <header className="title-bar">
      <div className="title-bar-brand">
        <LogoMark className="title-bar-logo" />
        <span className="title-bar-name">Nyxa</span>
      </div>

      <div className="window-controls">
        <button type="button" aria-label="Minimize window" onClick={() => window.nyxa.minimizeWindow()}>
          <Minus size={15} strokeWidth={1.6} />
        </button>
        <button
          type="button"
          aria-label="Maximize or restore window"
          onClick={() => window.nyxa.toggleMaximizeWindow()}
        >
          <Square size={12} strokeWidth={1.5} />
        </button>
        <button
          type="button"
          className="window-close"
          aria-label="Close window"
          onClick={() => window.nyxa.closeWindow()}
        >
          <X size={15} strokeWidth={1.6} />
        </button>
      </div>
    </header>
  );
}
