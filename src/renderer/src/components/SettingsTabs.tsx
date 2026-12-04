import type { KeyboardEvent } from 'react';
import { Gauge, Info, Palette, Rocket, Settings2 } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { useApp, type SettingsTab } from '../context/AppContext';

const tabs = [
  { id: 'general' as const, label: 'General', icon: Settings2 },
  { id: 'performance' as const, label: 'Performance', icon: Gauge },
  { id: 'launch' as const, label: 'Launch', icon: Rocket },
  { id: 'appearance' as const, label: 'Appearance', icon: Palette },
  { id: 'about' as const, label: 'About', icon: Info },
];

export function SettingsTabs() {
  const { activeSettingsTab, openSettings } = useApp();
  const reduceMotion = useReducedMotion();

  return (
    <div className="settings-tabs" role="tablist" aria-label="Settings sections" aria-orientation="vertical">
      {tabs.map((tab, index) => {
        const Icon = tab.icon;
        const active = activeSettingsTab === tab.id;
        const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
          let nextIndex = index;
          if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
            nextIndex = (index + 1) % tabs.length;
          } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
            nextIndex = (index - 1 + tabs.length) % tabs.length;
          } else if (event.key === 'Home') {
            nextIndex = 0;
          } else if (event.key === 'End') {
            nextIndex = tabs.length - 1;
          } else {
            return;
          }
          event.preventDefault();
          const nextTab = tabs[nextIndex];
          openSettings(nextTab.id);
          window.requestAnimationFrame(() => {
            document.getElementById(`settings-tab-${nextTab.id}`)?.focus();
          });
        };
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`settings-tab-${tab.id}`}
            aria-controls={`settings-panel-${tab.id}`}
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            className={`settings-tab ${active ? 'is-active' : ''}`}
            onClick={() => openSettings(tab.id as SettingsTab)}
            onKeyDown={handleKeyDown}
          >
            {active ? (
              <motion.span
                layoutId="settings-tab-indicator"
                className="settings-tab-indicator"
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 420, damping: 36, mass: 0.8 }
                }
              />
            ) : null}
            <Icon size={16} strokeWidth={1.7} />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
