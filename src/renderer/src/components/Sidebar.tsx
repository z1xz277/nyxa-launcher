import { Info, Rocket, ScrollText } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LogoMark } from './LogoMark';

export function Sidebar() {
  const { appInfo, openLogs, openSettings, status } = useApp();
  const statusLabel = status.state === 'running' ? 'App running' : status.state === 'error' ? 'Needs attention' : 'All systems ready';

  return (
    <aside className="sidebar sidebar-glass">
      <div className="sidebar-brand">
        <div className="brand-mark">
          <LogoMark className="brand-mark-svg" />
        </div>
        <div>
          <div className="brand-name">Nyxa</div>
          <div className="brand-caption">Desktop launcher</div>
        </div>
      </div>

      <nav className="sidebar-nav" aria-label="Primary navigation">
        <button type="button" className="nav-item active" aria-current="page">
          <Rocket size={17} strokeWidth={1.7} />
          <span>Launcher</span>
        </button>
        <button type="button" className="nav-item" onClick={() => void openLogs()}>
          <ScrollText size={17} strokeWidth={1.7} />
          <span>Logs</span>
        </button>
        <button type="button" className="nav-item" onClick={() => openSettings('about')}>
          <Info size={17} strokeWidth={1.7} />
          <span>About</span>
        </button>
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-status">
          <span className={`status-dot status-dot-${status.state}`} aria-hidden="true" />
          <div>
            <div className="sidebar-status-label">{statusLabel}</div>
            <div className="sidebar-status-meta">Nyxa {appInfo.version}</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
