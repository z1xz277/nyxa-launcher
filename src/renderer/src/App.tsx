import { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { BackgroundScene } from './components/BackgroundScene';
import { Hero } from './components/Hero';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { StatusBar } from './components/StatusBar';
import { TitleBar } from './components/TitleBar';
import { Toast } from './components/Toast';
import { AppProvider, useApp } from './context/AppContext';

function NyxaApp() {
  const { settings, settingsOpen, launch } = useApp();

  useEffect(() => {
    document.documentElement.dataset.motion = settings.reduceMotion ? 'reduced' : 'full';
  }, [settings.reduceMotion]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isInteractive = target?.closest('button, input, select, textarea, a, [contenteditable="true"]');
      if (event.key === 'Enter' && !settingsOpen && !isInteractive) {
        event.preventDefault();
        void launch();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [launch, settingsOpen]);

  return (
    <MotionConfig reducedMotion={settings.reduceMotion ? 'always' : 'user'}>
      <div className="app" data-density={settings.uiDensity}>
        <BackgroundScene />
        <div className="window-shell">
          <TitleBar />
          <div className="app-body">
            <Sidebar />
            <main className="main-content">
              <Hero />
              <StatusBar />
            </main>
          </div>
        </div>
        <SettingsModal />
        <Toast />
      </div>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <AppProvider>
      <NyxaApp />
    </AppProvider>
  );
}
