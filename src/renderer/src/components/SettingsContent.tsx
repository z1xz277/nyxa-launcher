import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Check,
  FolderOpen,
  HardDrive,
  Info,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SegmentedControl } from './SegmentedControl';
import { Select } from './Select';
import { Toggle } from './Toggle';

function SectionHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="settings-section-heading">
      <h2 id="settings-content-title">{title}</h2>
      <p>{description}</p>
    </div>
  );
}

function GeneralSettings() {
  const { settings, updateSettings } = useApp();

  return (
    <>
      <SectionHeading
        title="General"
        description="Small preferences that keep Nyxa out of your way."
      />
      <div className="settings-group">
        <Toggle
          label="Launch on startup"
          description="Open Nyxa when you sign in to your computer."
          checked={settings.launchOnStartup}
          onChange={(launchOnStartup) => updateSettings({ launchOnStartup })}
        />
        <Toggle
          label="Minimize to tray"
          description="Keep Nyxa running in the system tray when its window is closed."
          checked={settings.minimizeToTray}
          onChange={(minimizeToTray) => updateSettings({ minimizeToTray })}
        />
        <Toggle
          label="Close after launch"
          description="Close the launcher window once your app starts successfully."
          checked={settings.closeAfterLaunch}
          onChange={(closeAfterLaunch) => updateSettings({ closeAfterLaunch })}
        />
        <Select
          label="Language"
          description="More languages will be added in a future release."
          value={settings.language}
          options={[{ value: 'en-US', label: 'English (US)' }]}
          onChange={() => undefined}
          disabled
        />
      </div>
    </>
  );
}

function PerformanceSettings() {
  const { settings, updateSettings } = useApp();

  return (
    <>
      <SectionHeading
        title="Performance"
        description="Save the profile you want to use for this app."
      />
      <div className="safety-note">
        <ShieldCheck size={16} strokeWidth={1.7} />
        <p>
          These are saved preferences only. Nyxa does not change process priority, close apps,
          delete files, or modify running software.
        </p>
      </div>
      <div className="settings-group">
        <Select
          label="FPS preset"
          description="A label for your preferred profile. No game-specific flags are added."
          value={settings.fpsPreset}
          options={[
            { value: 'default', label: 'Default' },
            { value: 'balanced', label: 'Balanced' },
            { value: 'performance', label: 'Performance' },
            { value: 'max', label: 'Max' },
          ]}
          onChange={(fpsPreset) => updateSettings({ fpsPreset })}
        />
        <Select
          label="Process priority"
          description="Remembered for your reference; the launched app keeps its own priority."
          value={settings.processPriority}
          options={[
            { value: 'normal', label: 'Normal' },
            { value: 'above-normal', label: 'Above normal' },
            { value: 'high', label: 'High' },
          ]}
          onChange={(processPriority) => updateSettings({ processPriority })}
        />
        <Toggle
          label="Close background apps on launch"
          description="Placeholder preference. Nyxa will never close other applications."
          checked={settings.closeBackgroundApps}
          onChange={(closeBackgroundApps) => updateSettings({ closeBackgroundApps })}
        />
        <Toggle
          label="Clean temp files before launch"
          description="Placeholder preference. Nyxa will never delete files."
          checked={settings.cleanTempFiles}
          onChange={(cleanTempFiles) => updateSettings({ cleanTempFiles })}
        />
      </div>
    </>
  );
}

function LaunchSettings() {
  const { settings, updateSettings, notify } = useApp();
  const [picking, setPicking] = useState(false);

  const pickExecutable = async () => {
    if (!window.nyxa || picking) {
      return;
    }
    setPicking(true);
    try {
      const result = await window.nyxa.pickExecutable();
      if (!result.canceled && result.path) {
        updateSettings({ executablePath: result.path });
        notify('Executable selected.');
      }
    } catch {
      notify('Nyxa could not open the file picker.', 'error');
    } finally {
      setPicking(false);
    }
  };

  return (
    <>
      <SectionHeading
        title="Launch"
        description="Choose what starts, how it starts, and where it starts from."
      />
      <div className="settings-group launch-settings-group">
        <div className="field-block">
          <label htmlFor="executable-path" className="setting-label">
            Executable path
          </label>
          <p className="setting-description">Select the game or app executable.</p>
          <div className="input-with-action">
            <input
              id="executable-path"
              className="text-input"
              type="text"
              value={settings.executablePath}
              placeholder="C:\\Games\\YourGame\\game.exe"
              spellCheck={false}
              onChange={(event) => updateSettings({ executablePath: event.target.value })}
            />
            <button type="button" className="input-action" onClick={() => void pickExecutable()}>
              <FolderOpen size={15} strokeWidth={1.7} />
              {picking ? 'Opening…' : 'Browse'}
            </button>
          </div>
        </div>

        <div className="field-block">
          <label htmlFor="launch-arguments" className="setting-label">
            Custom launch arguments
          </label>
          <p className="setting-description">
            Use quotes around values that contain spaces. Example: --windowed --profile &quot;Cool Place&quot;
          </p>
          <input
            id="launch-arguments"
            className="text-input"
            type="text"
            value={settings.launchArguments}
            placeholder="--windowed"
            spellCheck={false}
            onChange={(event) => updateSettings({ launchArguments: event.target.value })}
          />
        </div>

        <div className="field-block">
          <label htmlFor="working-directory" className="setting-label">
            Working directory
          </label>
          <p className="setting-description">
            Optional. When empty, Nyxa uses the folder that contains the executable.
          </p>
          <input
            id="working-directory"
            className="text-input"
            type="text"
            value={settings.workingDirectory}
            placeholder="C:\\Games\\YourGame"
            spellCheck={false}
            onChange={(event) => updateSettings({ workingDirectory: event.target.value })}
          />
        </div>

        <Toggle
          label="Verify path before launch"
          description="Check that the executable and working directory still exist."
          checked={settings.verifyPathBeforeLaunch}
          onChange={(verifyPathBeforeLaunch) => updateSettings({ verifyPathBeforeLaunch })}
        />
      </div>
      <div className="safety-note safety-note-quiet">
        <Info size={15} strokeWidth={1.7} />
        <p>Nyxa launches executables directly with shell execution disabled.</p>
      </div>
    </>
  );
}

function AppearanceSettings() {
  const { settings, updateSettings } = useApp();

  return (
    <>
      <SectionHeading
        title="Appearance"
        description="Keep the scene calm, or make the interface a little denser."
      />
      <div className="settings-group">
        <div className="setting-row stacked-setting-row">
          <div className="setting-row-copy">
            <div className="setting-label">Background animation</div>
            <p className="setting-description">Controls star drift, fog breathing, and parallax.</p>
          </div>
          <SegmentedControl
            label="Background animation intensity"
            value={settings.backgroundIntensity}
            options={[
              { value: 'off', label: 'Off' },
              { value: 'subtle', label: 'Subtle' },
              { value: 'normal', label: 'Normal' },
            ]}
            onChange={(backgroundIntensity) => updateSettings({ backgroundIntensity })}
          />
        </div>
        <Toggle
          label="Reduce motion"
          description="Disable parallax and keep interface transitions short and simple."
          checked={settings.reduceMotion}
          onChange={(reduceMotion) => updateSettings({ reduceMotion })}
        />
        <div className="setting-row stacked-setting-row">
          <div className="setting-row-copy">
            <div className="setting-label">UI density</div>
            <p className="setting-description">Choose how much breathing room controls get.</p>
          </div>
          <SegmentedControl
            label="Interface density"
            value={settings.uiDensity}
            options={[
              { value: 'comfortable', label: 'Comfortable' },
              { value: 'compact', label: 'Compact' },
            ]}
            onChange={(uiDensity) => updateSettings({ uiDensity })}
          />
        </div>
      </div>
      <div className="appearance-preview">
        <Sparkles size={16} strokeWidth={1.7} />
        <span>Monochrome by design. No neon, no colored accents.</span>
      </div>
    </>
  );
}

function AboutSettings() {
  const { appInfo, openLogs, resetSettings, notify } = useApp();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <>
      <SectionHeading title="About" description="Nyxa is a focused launcher, nothing more." />
      <div className="about-block">
        <div className="about-brand">
          <div className="about-mark">N</div>
          <div>
            <div className="about-name">Nyxa</div>
            <div className="about-version">Version {appInfo.version}</div>
          </div>
        </div>
        <p className="about-copy">
          A clean desktop launcher for starting your games and apps with saved preferences.
          Nyxa never injects code, edits memory, bypasses anti-cheat, or modifies other processes.
        </p>
      </div>

      <div className="settings-group about-actions">
        <button type="button" className="wide-action" onClick={() => void openLogs()}>
          <HardDrive size={16} strokeWidth={1.7} />
          <span>
            <strong>Open logs folder</strong>
            <small>Inspect launcher activity and errors.</small>
          </span>
        </button>
        <div className="reset-row">
          <div>
            <div className="setting-label">Reset settings</div>
            <p className="setting-description">Restore every preference to its default.</p>
          </div>
          {confirmReset ? (
            <div className="reset-confirm">
              <button
                type="button"
                className="input-action"
                onClick={() => {
                  void resetSettings();
                  setConfirmReset(false);
                }}
              >
                <Check size={14} />
                Confirm
              </button>
              <button type="button" className="text-action" onClick={() => setConfirmReset(false)}>
                Cancel
              </button>
            </div>
          ) : (
            <button type="button" className="reset-button" onClick={() => setConfirmReset(true)}>
              <RotateCcw size={14} strokeWidth={1.7} />
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="credits">
        <div className="credits-label">Credits</div>
        <p>
          Background photography by Unsplash. Built with Electron, React, TypeScript, Tailwind
          CSS, and Framer Motion.
        </p>
        <button
          type="button"
          className="text-action"
          onClick={() => notify('Background: “Milky way over mountains and forests at night” via Unsplash.')}
        >
          Photo details
        </button>
      </div>
    </>
  );
}

export function SettingsContent() {
  const { activeSettingsTab } = useApp();
  const reduceMotion = useReducedMotion();

  return (
    <div className="settings-content" id={`settings-panel-${activeSettingsTab}`} role="tabpanel" aria-labelledby={`settings-tab-${activeSettingsTab}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeSettingsTab}
          initial={reduceMotion ? false : { opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, x: -6 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        >
          {activeSettingsTab === 'general' ? <GeneralSettings /> : null}
          {activeSettingsTab === 'performance' ? <PerformanceSettings /> : null}
          {activeSettingsTab === 'launch' ? <LaunchSettings /> : null}
          {activeSettingsTab === 'appearance' ? <AppearanceSettings /> : null}
          {activeSettingsTab === 'about' ? <AboutSettings /> : null}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
