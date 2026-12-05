import { motion, useReducedMotion } from 'framer-motion';
import { Download, Play, Plus, RefreshCw, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GlassPanel } from './GlassPanel';

interface HomeViewProps {
  onOpenLibrary: () => void;
}

const STAGE_LABEL: Record<string, string> = {
  checking: 'Finding the official installer…',
  downloading: 'Downloading the Roblox installer…',
  verifying: 'Verifying the Roblox signature…',
  launching: 'Starting the installer…',
};

export function HomeView({ onOpenLibrary }: HomeViewProps) {
  const { games, icons, selected, play, player, checking, refreshPlayer, installPlayer, installing, progress } =
    useApp();
  const reduceMotion = useReducedMotion();

  const current = games.find((game) => game.placeId === selected) ?? games[0] ?? null;
  const needsInstall = !player.installed;
  const canPlay = Boolean(current) && !installing;

  return (
    <div className="home">
      <GlassPanel className="hero">
        {current ? (
          <div className="hero-body">
            <div className="hero-art">
              {icons[current.placeId] ? (
                <img src={icons[current.placeId]} alt="" className="hero-art-image" />
              ) : (
                <span className="hero-art-fallback">{current.name.slice(0, 2)}</span>
              )}
            </div>
            <div className="hero-copy">
              <p className="eyebrow">Ready to play</p>
              <h1 className="hero-title">{current.name}</h1>
              <p className="hero-subtitle">
                {current.creator ? `by ${current.creator}` : 'Saved experience'}
              </p>
              <div className="hero-actions">
                <motion.button
                  type="button"
                  className="button button-primary"
                  onClick={() => void play(current.placeId)}
                  disabled={!canPlay}
                  whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                >
                  <Play size={16} strokeWidth={2} />
                  Play
                </motion.button>
                <button type="button" className="button button-ghost" onClick={onOpenLibrary}>
                  Library
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="hero-body hero-empty">
            <div className="hero-copy">
              <p className="eyebrow">Welcome to Nyxa</p>
              <h1 className="hero-title">Add your first experience</h1>
              <p className="hero-subtitle">
                Paste a place ID or a roblox.com game link and Nyxa keeps it ready to launch.
              </p>
              <div className="hero-actions">
                <button type="button" className="button button-primary" onClick={onOpenLibrary}>
                  <Plus size={16} strokeWidth={2} />
                  Add a game
                </button>
              </div>
            </div>
          </div>
        )}
      </GlassPanel>

      <GlassPanel className="player-card">
        <div className="player-card-head">
          <div>
            <p className="eyebrow">Roblox Player</p>
            <h2 className="card-title">
              {checking
                ? 'Checking…'
                : needsInstall
                  ? 'Not installed yet'
                  : player.updateAvailable
                    ? 'An update is ready'
                    : 'Up to date'}
            </h2>
            <p className="card-subtitle">
              {player.latestVersion ? `Latest build ${player.latestVersion}` : 'Version unavailable'}
              {player.installedUpload ? ` · installed ${player.installedUpload.replace('version-', '').slice(0, 8)}` : ''}
            </p>
          </div>

          <div className="player-card-actions">
            {needsInstall || player.updateAvailable ? (
              <button
                type="button"
                className="button button-primary"
                onClick={() => void installPlayer()}
                disabled={installing}
              >
                <Download size={15} strokeWidth={1.9} />
                {needsInstall ? 'Install Roblox' : 'Update Roblox'}
              </button>
            ) : null}
            <button
              type="button"
              className="button button-ghost"
              onClick={() => void refreshPlayer()}
              disabled={checking || installing}
              aria-label="Check for a Roblox update"
            >
              <RefreshCw size={15} strokeWidth={1.8} className={checking ? 'spin' : undefined} />
              Check
            </button>
          </div>
        </div>

        {installing && progress ? (
          <div className="progress" role="status">
            <div className="progress-track">
              <div className="progress-fill" style={{ transform: `scaleX(${progress.percent / 100})` }} />
            </div>
            <p className="progress-label">
              {STAGE_LABEL[progress.stage] ?? 'Working…'} {progress.percent}%
            </p>
          </div>
        ) : null}

        {player.error ? <p className="card-error">{player.error}</p> : null}

        <p className="card-footnote">
          <ShieldCheck size={14} strokeWidth={1.8} />
          Nyxa only downloads Roblox’s official installer from Roblox’s CDN and checks its signature.
        </p>
      </GlassPanel>

      {games.length > 0 ? (
        <section className="recent">
          <h2 className="section-title">Your experiences</h2>
          <div className="recent-row">
            {games.slice(0, 4).map((game) => (
              <button
                key={game.placeId}
                type="button"
                className={`recent-chip ${game.placeId === current?.placeId ? 'recent-chip-active' : ''}`}
                onClick={() => void play(game.placeId)}
              >
                {icons[game.placeId] ? (
                  <img src={icons[game.placeId]} alt="" className="recent-chip-art" />
                ) : (
                  <span className="recent-chip-art recent-chip-fallback">{game.name.slice(0, 2)}</span>
                )}
                <span className="recent-chip-name">{game.name}</span>
              </button>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
