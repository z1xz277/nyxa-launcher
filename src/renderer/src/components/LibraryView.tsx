import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Play, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GlassPanel } from './GlassPanel';

export function LibraryView() {
  const { games, icons, addGame, removeGame, play, installing } = useApp();
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const reduceMotion = useReducedMotion();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!input.trim() || busy) {
      return;
    }
    setBusy(true);
    const added = await addGame(input);
    setBusy(false);
    if (added) {
      setInput('');
    }
  };

  return (
    <div className="library">
      <GlassPanel className="add-bar">
        <form className="add-form" onSubmit={(event) => void submit(event)}>
          <label className="visually-hidden" htmlFor="add-game">
            Place ID or game link
          </label>
          <input
            id="add-game"
            className="input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Place ID or roblox.com/games link"
            autoComplete="off"
            spellCheck={false}
          />
          <button type="submit" className="button button-primary" disabled={busy || !input.trim()}>
            <Plus size={15} strokeWidth={2} />
            {busy ? 'Adding…' : 'Add'}
          </button>
        </form>
        <p className="add-hint">
          Nyxa reads the game name and icon from Roblox’s public API, then launches through Roblox’s own handler.
        </p>
      </GlassPanel>

      {games.length === 0 ? (
        <p className="empty">Your library is empty. Add an experience above to get started.</p>
      ) : (
        <div className="game-grid">
          {games.map((game) => (
            <motion.article
              key={game.placeId}
              className="game-card"
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="game-card-art">
                {icons[game.placeId] ? (
                  <img src={icons[game.placeId]} alt="" />
                ) : (
                  <span className="game-card-fallback">{game.name.slice(0, 2)}</span>
                )}
              </div>
              <div className="game-card-body">
                <h3 className="game-card-name">{game.name}</h3>
                <p className="game-card-meta">{game.creator || `Place ${game.placeId}`}</p>
                <div className="game-card-actions">
                  <button
                    type="button"
                    className="button button-primary button-small"
                    onClick={() => void play(game.placeId)}
                    disabled={installing}
                  >
                    <Play size={13} strokeWidth={2} />
                    Play
                  </button>
                  <button
                    type="button"
                    className="button button-ghost button-small"
                    onClick={() => void removeGame(game.placeId)}
                    aria-label={`Remove ${game.name}`}
                  >
                    <Trash2 size={13} strokeWidth={1.8} />
                  </button>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      )}
    </div>
  );
}
