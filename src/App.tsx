import { useState } from 'react';
import { appVersion } from './core/report';
import { newSeed } from './core/rng';
import { DIFFICULTIES, type Difficulty, type GameSettings, type Mode } from './core/types';
import { GAMES, type GameEntry } from './games/registry';
import { InstallCard } from './ui/InstallCard';

type Screen =
  | { name: 'home' }
  | { name: 'setup'; game: GameEntry }
  | { name: 'play'; game: GameEntry; settings: GameSettings };

const PREFS_KEY = 'epreuves:prefs';
function loadPrefs(): Record<string, { mode: Mode; difficulty: Difficulty }> {
  try { return JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}'); } catch { return {}; }
}
function savePrefs(id: string, mode: Mode, difficulty: Difficulty) {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify({ ...loadPrefs(), [id]: { mode, difficulty } })); } catch { /* stockage indisponible */ }
}

function Setup({ game, onPlay }: { game: GameEntry; onPlay: (s: GameSettings) => void }) {
  const prefs = loadPrefs()[game.id];
  const [mode, setMode] = useState<Mode>(prefs?.mode && game.modes.some((m) => m.id === prefs.mode) ? prefs.mode : game.modes[0].id);
  const [difficulty, setDifficulty] = useState<Difficulty>(prefs?.difficulty ?? 'normal');
  const [seed, setSeed] = useState('');
  const needsDifficulty = mode === 'ia';

  return (
    <div>
      <div className="card">
        <div className="muted small">{game.origin}</div>
        <ul className="rules">{game.rules.map((r) => <li key={r}>{r}</li>)}</ul>
      </div>
      {game.modes.length > 1 && (
        <>
          <label className="field">Mode</label>
          <div className="seg">
            {game.modes.map((m) => (
              <button key={m.id} className={mode === m.id ? 'on' : ''} onClick={() => setMode(m.id)}>{m.label}</button>
            ))}
          </div>
        </>
      )}
      {needsDifficulty && (
        <>
          <label className="field">Difficulté</label>
          <div className="seg">
            {DIFFICULTIES.map((d) => (
              <button key={d.id} className={difficulty === d.id ? 'on' : ''} onClick={() => setDifficulty(d.id)}>{d.label}</button>
            ))}
          </div>
        </>
      )}
      <label className="field">N° de partie (facultatif, pour rejouer une partie précise)</label>
      <input className="text" inputMode="numeric" placeholder="Au hasard" value={seed} onChange={(e) => setSeed(e.target.value.replace(/\D/g, ''))} />
      <button
        className="btn primary block"
        style={{ marginTop: 18 }}
        onClick={() => {
          savePrefs(game.id, mode, difficulty);
          onPlay({ mode, difficulty, seed: seed ? Number(seed) : newSeed() });
        }}
      >
        Jouer
      </button>
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'home' });

  if (screen.name === 'home') {
    return (
      <div>
        <div className="brand">ÉPREU<span>V</span>ES</div>
        <p className="subtitle">Jeux de stratégie et de logique, en solo ou à deux.</p>
        <InstallCard />
        {GAMES.map((g) => (
          <button key={g.id} className="card game-card" onClick={() => setScreen({ name: 'setup', game: g })}>
            <div className="origin">{g.origin}</div>
            <h2>{g.name}</h2>
            <p>{g.pitch}</p>
          </button>
        ))}
        <p className="muted small center">Version {appVersion()}</p>
      </div>
    );
  }

  const { game } = screen;
  const back = () => setScreen(screen.name === 'play' ? { name: 'setup', game } : { name: 'home' });

  return (
    <div>
      <div className="topbar">
        <button className="icon-btn" onClick={back} aria-label="Retour">←</button>
        <h1>{game.name}</h1>
        {screen.name === 'play' && <button className="icon-btn" onClick={() => setScreen({ name: 'home' })} aria-label="Accueil">⌂</button>}
      </div>
      {screen.name === 'setup' ? (
        <Setup game={game} onPlay={(settings) => setScreen({ name: 'play', game, settings })} />
      ) : (
        <game.View
          key={screen.settings.seed}
          settings={screen.settings}
          onRestart={() => setScreen({ name: 'play', game, settings: { ...screen.settings, seed: newSeed() } })}
        />
      )}
    </div>
  );
}
