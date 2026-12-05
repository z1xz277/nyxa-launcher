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
import type {
  AppInfo,
  InstallProgress,
  NyxaSettings,
  PlayerStatus,
  SavedGame,
} from '../../../shared/types';

export interface Notice {
  id: number;
  message: string;
  tone: 'success' | 'error';
}

interface AppContextValue {
  settings: NyxaSettings;
  updateSettings: (patch: Partial<NyxaSettings>) => Promise<void>;
  resetSettings: () => Promise<void>;
  notice: Notice | null;
  showNotice: (message: string, tone?: 'success' | 'error') => void;
  player: PlayerStatus;
  checking: boolean;
  refreshPlayer: () => Promise<void>;
  installPlayer: () => Promise<void>;
  installing: boolean;
  progress: InstallProgress | null;
  games: SavedGame[];
  icons: Record<string, string>;
  addGame: (input: string) => Promise<boolean>;
  removeGame: (placeId: string) => Promise<void>;
  play: (placeId: string) => Promise<void>;
  selected: string | null;
  setSelected: (placeId: string | null) => void;
  appInfo: AppInfo | null;
}

const EMPTY_PLAYER: PlayerStatus = {
  installed: false,
  installedVersion: null,
  installedUpload: null,
  playerPath: null,
  latestVersion: null,
  latestUpload: null,
  updateAvailable: false,
  checkedAt: null,
  error: null,
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<NyxaSettings>(DEFAULT_SETTINGS);
  const [player, setPlayer] = useState<PlayerStatus>(EMPTY_PLAYER);
  const [checking, setChecking] = useState(true);
  const [installing, setInstalling] = useState(false);
  const [progress, setProgress] = useState<InstallProgress | null>(null);
  const [icons, setIcons] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const noticeTimer = useRef<number>(0);

  const showNotice = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    window.clearTimeout(noticeTimer.current);
    setNotice({ id: Date.now(), message, tone });
    noticeTimer.current = window.setTimeout(() => setNotice(null), 3600);
  }, []);

  const refreshPlayer = useCallback(async () => {
    setChecking(true);
    try {
      setPlayer(await window.nyxa.checkPlayer());
    } catch {
      setPlayer((current) => ({ ...current, error: 'Could not reach Roblox.' }));
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      const loaded = await window.nyxa.getSettings();
      if (!active) {
        return;
      }
      setSettings(loaded);
      setSelected(loaded.lastPlayedPlaceId ?? loaded.games[0]?.placeId ?? null);
      setAppInfo(await window.nyxa.getAppInfo());
      await refreshPlayer();
    })();
    const unsubscribe = window.nyxa.onInstallProgress((value) => setProgress(value));
    return () => {
      active = false;
      unsubscribe();
    };
  }, [refreshPlayer]);

  useEffect(() => {
    const placeIds = settings.games.map((game) => game.placeId);
    if (placeIds.length === 0) {
      setIcons({});
      return;
    }
    let active = true;
    void window.nyxa.getGameIcons(placeIds).then((loaded) => {
      if (active) {
        setIcons(loaded);
      }
    });
    return () => {
      active = false;
    };
  }, [settings.games]);

  const updateSettings = useCallback(async (patch: Partial<NyxaSettings>) => {
    const saved = await window.nyxa.saveSettings({ ...settings, ...patch });
    setSettings(saved);
  }, [settings]);

  const resetSettings = useCallback(async () => {
    const saved = await window.nyxa.resetSettings();
    setSettings(saved);
    setSelected(saved.games[0]?.placeId ?? null);
    showNotice('Settings reset to defaults.');
  }, [showNotice]);

  const installPlayer = useCallback(async () => {
    setInstalling(true);
    setProgress({ stage: 'checking', percent: 2 });
    const result = await window.nyxa.installPlayer();
    setInstalling(false);
    setProgress(null);
    if (result.ok) {
      showNotice('Roblox is installing. Nyxa will pick up the new version.');
      window.setTimeout(() => void refreshPlayer(), 12000);
    } else {
      showNotice(result.error ?? 'The install failed.', 'error');
    }
  }, [refreshPlayer, showNotice]);

  const addGame = useCallback(
    async (input: string) => {
      try {
        const game = await window.nyxa.resolveGame(input);
        if (settings.games.some((entry) => entry.placeId === game.placeId)) {
          showNotice(`${game.name} is already in your library.`, 'error');
          return false;
        }
        const saved: SavedGame = {
          placeId: game.placeId,
          universeId: game.universeId,
          name: game.name,
          creator: game.creator,
          iconUrl: game.iconUrl,
        };
        await updateSettings({ games: [...settings.games, saved] });
        setSelected(game.placeId);
        showNotice(`${game.name} added.`);
        return true;
      } catch (error) {
        showNotice(error instanceof Error ? error.message : 'That game could not be found.', 'error');
        return false;
      }
    },
    [settings.games, showNotice, updateSettings],
  );

  const removeGame = useCallback(
    async (placeId: string) => {
      const games = settings.games.filter((game) => game.placeId !== placeId);
      await updateSettings({
        games,
        lastPlayedPlaceId: settings.lastPlayedPlaceId === placeId ? null : settings.lastPlayedPlaceId,
      });
      if (selected === placeId) {
        setSelected(games[0]?.placeId ?? null);
      }
      showNotice('Removed from your library.');
    },
    [selected, settings.games, settings.lastPlayedPlaceId, showNotice, updateSettings],
  );

  const play = useCallback(
    async (placeId: string) => {
      const result = await window.nyxa.playGame(placeId);
      if (result.ok) {
        setSelected(placeId);
        setSettings((current) => ({ ...current, lastPlayedPlaceId: placeId }));
        showNotice('Roblox is starting.');
      } else {
        showNotice(result.error ?? 'Roblox could not be started.', 'error');
      }
    },
    [showNotice],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      settings,
      updateSettings,
      resetSettings,
      notice,
      showNotice,
      player,
      checking,
      refreshPlayer,
      installPlayer,
      installing,
      progress,
      games: settings.games,
      icons,
      addGame,
      removeGame,
      play,
      selected,
      setSelected,
      appInfo,
    }),
    [
      addGame,
      appInfo,
      checking,
      icons,
      installPlayer,
      installing,
      notice,
      play,
      player,
      progress,
      refreshPlayer,
      removeGame,
      resetSettings,
      selected,
      settings,
      showNotice,
      updateSettings,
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
