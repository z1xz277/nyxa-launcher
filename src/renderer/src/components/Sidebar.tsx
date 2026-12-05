import { motion, useReducedMotion } from 'framer-motion';
import { Home, LayoutGrid, Settings2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LogoMark } from './LogoMark';
import type { ViewId } from '../App';

interface SidebarProps {
  view: ViewId;
  onNavigate: (view: ViewId) => void;
}

const NAV: { id: ViewId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'library', label: 'Library', icon: LayoutGrid },
  { id: 'settings', label: 'Settings', icon: Settings2 },
];

export function Sidebar({ view, onNavigate }: SidebarProps) {
  const { player, checking, games, appInfo } = useApp();
  const reduceMotion = useReducedMotion();

  const statusLabel = checking
    ? 'Checking Roblox…'
    : !player.installed
      ? 'Roblox not installed'
      : player.updateAvailable
        ? 'Update available'
        : 'Player up to date';

  return (
    <nav className="sidebar" aria-label="Primary">
      <div className="sidebar-top">
        <div className="sidebar-brand">
          <LogoMark className="sidebar-logo" />
          <div>
            <p className="sidebar-name">Nyxa</p>
            <p className="sidebar-tagline">Roblox bootstrapper</p>
          </div>
        </div>

        <ul className="sidebar-nav">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={`nav-item ${active ? 'nav-item-active' : ''}`}
                  onClick={() => onNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                >
                  {active ? (
                    reduceMotion ? (
                      <span className="nav-pill" />
                    ) : (
                      <motion.span
                        layoutId="nav-pill"
                        className="nav-pill"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      />
                    )
                  ) : null}
                  <Icon size={16} strokeWidth={1.7} />
                  <span className="nav-label">{item.label}</span>
                  {item.id === 'library' && games.length > 0 ? (
                    <span className="nav-count">{games.length}</span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="sidebar-status">
        <span
          className={`status-dot ${
            checking ? 'status-dot-idle' : player.updateAvailable || !player.installed ? 'status-dot-warn' : 'status-dot-ok'
          }`}
        />
        <div>
          <p className="sidebar-status-label">{statusLabel}</p>
          <p className="sidebar-status-value">
            {player.latestVersion ? `Latest ${player.latestVersion}` : 'Version unknown'}
          </p>
        </div>
      </div>

      {appInfo ? <p className="sidebar-version">Nyxa {appInfo.version}</p> : null}
    </nav>
  );
}
