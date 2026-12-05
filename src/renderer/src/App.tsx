import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AppProvider, useApp } from './context/AppContext';
import { BackgroundScene } from './components/BackgroundScene';
import { TitleBar } from './components/TitleBar';
import { Sidebar } from './components/Sidebar';
import { HomeView } from './components/HomeView';
import { LibraryView } from './components/LibraryView';
import { SettingsView } from './components/SettingsView';
import { Toast } from './components/Toast';

export type ViewId = 'home' | 'library' | 'settings';

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}

function Shell() {
  const [view, setView] = useState<ViewId>('home');
  const reduceMotion = useReducedMotion();
  const { settings } = useApp();

  return (
    <>
      <BackgroundScene />
      <div className={`app-shell density-${settings.uiDensity}`}>
        <TitleBar />
        <div className="app-body">
          <Sidebar view={view} onNavigate={setView} />
          <main className="app-main">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={view}
                className="view"
                initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                {view === 'home' ? <HomeView onOpenLibrary={() => setView('library')} /> : null}
                {view === 'library' ? <LibraryView /> : null}
                {view === 'settings' ? <SettingsView /> : null}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
        <Toast />
      </div>
    </>
  );
}
