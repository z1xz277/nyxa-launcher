import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { DEFAULT_SETTINGS } from '../../../shared/settings';
import type { AppInfo, LaunchStatus, NyxaSettings } from '../../../shared/types';

export type SettingsTab = 'general' | 'performance' | 'launch' | 'appearance' | 'about';

export interface Notice {
  id: number;
  message: string;
  tone: 'neutral' | 'error';
}

interface AppContextValue {
  settings: NyxaSettings;
  appInfo: AppInfo;
  status: LaunchStatus;
  settingsOpen: boolean;
  activeSettingsTab: SettingsTab;
  notice: Notice | null;
  openSettings: (tab?: SettingsTab) => void;
  closeSettings: () => void;
  updateSettings: (patch: Partial<NyxaSettings>) => void;
  resetSettings: () => Promise<void>;
  launch: () => Promise<void>;
  openLogs: () => Promise<void>;
  notify: (message: string, tone?: Notice['tone']) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const initialStatus: LaunchStatus = {
  state: 'idle',
  message: 'Ready when you are.',
  updatedAt: new Date().toISOString(),
};

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<NyxaSettings>(DEFAULT_SETTINGS);
  const [appInfo, setAppInfo] = useState<AppInfo>({
    version: '1.0.0',
    platform: 'unknown',
    logsPath: '',
  });
  const [status, setStatus] = useState<LaunchStatus>(initialStatus);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeSettingsTab, setActiveSettingsTab] = useState<SettingsTab>('general');
  const [notice, setNotice] = useState<Notice | null>(null);
  const settingsRef = useRef(settings);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  const notify = useCallback((message: string, tone: Notice['tone'] = 'neutral') => {
    setNotice({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    let mounted = true;
    if (!window.nyxa) {
      return;
    }

    void window.nyxa
      .getSettings()
      .then((saved) => {
        if (mounted) {
          settingsRef.current = saved;
          setSettings(saved);
        }
      })
      .catch(() => notify('Nyxa could not load saved settings.', 'error'));

    void window.nyxa.getAppInfo().then((info) => {
      if (mounted) {
        setAppInfo(info);
      }
    });

    const unsubscribe = window.nyxa.onLaunchStatus((nextStatus) => {
      if (mounted) {
        setStatus(nextStatus);
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [notify]);

  useEffect(() => {
    if (!notice) {
      return;
    }
    const timeout = window.setTimeout(() => setNotice(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const openSettings = useCallback((tab: SettingsTab = 'general') => {
    setActiveSettingsTab(tab);
    setSettingsOpen(true);
  }, []);

  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  const updateSettings = useCallback(
    (patch: Partial<NyxaSettings>) => {
      const next = { ...settingsRef.current, ...patch };
      settingsRef.current = next;
      setSettings(next);

      if (!window.nyxa) {
        return;
      }

      saveQueue.current = saveQueue.current
        .then(() => window.nyxa.saveSettings(next))
        .then((saved) => {
          if (settingsRef.current === next) {
            settingsRef.current = saved;
            setSettings(saved);
          }
        })
        .catch(() => notify('Nyxa could not save that setting.', 'error'));
    },
    [notify],
  );

  const resetSettings = useCallback(async () => {
    if (!window.nyxa) {
      settingsRef.current = DEFAULT_SETTINGS;
      setSettings(DEFAULT_SETTINGS);
      return;
    }
    try {
      const defaults = await window.nyxa.resetSettings();
      settingsRef.current = defaults;
      setSettings(defaults);
      notify('Settings reset to defaults.');
    } catch {
      notify('Nyxa could not reset settings.', 'error');
    }
  }, [notify]);

  const launch = useCallback(async () => {
    if (!settingsRef.current.executablePath) {
      openSettings('launch');
      notify('Choose an executable to get started.');
      return;
    }
    if (!window.nyxa) {
      notify('Launching is only available in the desktop app.', 'error');
      return;
    }
    try {
      const result = await window.nyxa.launchApp();
      if (result.ok) {
        const saved = await window.nyxa.getSettings();
        settingsRef.current = saved;
        setSettings(saved);
      } else if (result.error) {
        notify(result.error, 'error');
      }
    } catch {
      notify('Nyxa could not reach the launcher service.', 'error');
    }
  }, [notify, openSettings]);

  const openLogs = useCallback(async () => {
    if (!window.nyxa) {
      notify('Logs are only available in the desktop app.', 'error');
      return;
    }
    try {
      await window.nyxa.openLogsFolder();
    } catch {
      notify('Nyxa could not open the logs folder.', 'error');
    }
  }, [notify]);

  const value = useMemo<AppContextValue>(
    () => ({
      settings,
      appInfo,
      status,
      settingsOpen,
      activeSettingsTab,
      notice,
      openSettings,
      closeSettings,
      updateSettings,
      resetSettings,
      launch,
      openLogs,
      notify,
    }),
    [
      settings,
      appInfo,
      status,
      settingsOpen,
      activeSettingsTab,
      notice,
      openSettings,
      closeSettings,
      updateSettings,
      resetSettings,
      launch,
      openLogs,
      notify,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used inside AppProvider.');
  }
  return context;
}
