import { FolderOpen, RotateCcw, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GlassPanel } from './GlassPanel';
import type { BackgroundIntensity, UiDensity } from '../../../shared/types';

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}

function ToggleRow({ label, description, checked, onChange }: ToggleRowProps) {
  return (
    <div className="row">
      <div>
        <p className="row-label">{label}</p>
        <p className="row-description">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={`switch ${checked ? 'switch-on' : ''}`}
        onClick={() => onChange(!checked)}
      >
        <span className="switch-thumb" />
      </button>
    </div>
  );
}

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
    <div className="row">
      <p className="row-label">{label}</p>
      <div className="segmented" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`segmented-item ${option.value === value ? 'segmented-item-active' : ''}`}
            onClick={() => onChange(option.value)}
            aria-pressed={option.value === value}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SettingsView() {
  const { settings, updateSettings, resetSettings, appInfo } = useApp();

  return (
    <div className="settings">
      <GlassPanel className="settings-card">
        <h2 className="card-title">Startup</h2>
        <ToggleRow
          label="Open Nyxa when Windows starts"
          description="Nyxa starts minimized so your games are one click away."
          checked={settings.launchOnStartup}
          onChange={(value) => void updateSettings({ launchOnStartup: value })}
        />
        <ToggleRow
          label="Keep Nyxa in the tray"
          description="Closing the window hides Nyxa instead of quitting it."
          checked={settings.minimizeToTray}
          onChange={(value) => void updateSettings({ minimizeToTray: value })}
        />
        <ToggleRow
          label="Hide Nyxa after launching a game"
          description="Nyxa steps out of the way once Roblox starts."
          checked={settings.hideAfterLaunch}
          onChange={(value) => void updateSettings({ hideAfterLaunch: value })}
        />
      </GlassPanel>

      <GlassPanel className="settings-card">
        <h2 className="card-title">Roblox</h2>
        <ToggleRow
          label="Update the player automatically"
          description="Nyxa checks Roblox for the newest build and installs it when you press Play."
          checked={settings.autoUpdatePlayer}
          onChange={(value) => void updateSettings({ autoUpdatePlayer: value })}
        />
        <div className="row">
          <div>
            <p className="row-label">Channel</p>
            <p className="row-description">Leave empty for the public release build.</p>
          </div>
          <input
            className="input input-small"
            value={settings.channel}
            onChange={(event) => void updateSettings({ channel: event.target.value })}
            placeholder="production"
            aria-label="Roblox channel"
            spellCheck={false}
          />
        </div>
      </GlassPanel>

      <GlassPanel className="settings-card">
        <h2 className="card-title">Appearance</h2>
        <Segmented<BackgroundIntensity>
          label="Background"
          value={settings.backgroundIntensity}
          options={[
            { value: 'off', label: 'Off' },
            { value: 'subtle', label: 'Subtle' },
            { value: 'normal', label: 'Full' },
          ]}
          onChange={(value) => void updateSettings({ backgroundIntensity: value })}
        />
        <Segmented<UiDensity>
          label="Density"
          value={settings.uiDensity}
          options={[
            { value: 'comfortable', label: 'Comfortable' },
            { value: 'compact', label: 'Compact' },
          ]}
          onChange={(value) => void updateSettings({ uiDensity: value })}
        />
        <ToggleRow
          label="Reduce motion"
          description="Turns off the starfield drift and glass highlights."
          checked={settings.reduceMotion}
          onChange={(value) => void updateSettings({ reduceMotion: value })}
        />
      </GlassPanel>

      <GlassPanel className="settings-card">
        <h2 className="card-title">About</h2>
        <p className="card-subtitle">
          Nyxa {appInfo?.version ?? ''} · a launcher that starts Roblox through Roblox’s own handler.
        </p>
        <p className="card-footnote">
          <ShieldCheck size={14} strokeWidth={1.8} />
          Nyxa never injects code, edits memory, changes the game client or bypasses anti-cheat.
        </p>
        <div className="settings-actions">
          <button type="button" className="button button-ghost" onClick={() => void window.nyxa.openLogsFolder()}>
            <FolderOpen size={15} strokeWidth={1.8} />
            Open logs
          </button>
          <button type="button" className="button button-ghost" onClick={() => void resetSettings()}>
            <RotateCcw size={15} strokeWidth={1.8} />
            Reset settings
          </button>
        </div>
      </GlassPanel>
    </div>
  );
}
