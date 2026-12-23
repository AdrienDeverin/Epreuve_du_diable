import type { GameInfo } from '../core/types';

/** Règles d'un jeu : vidéo explicative (voix off + musique) puis le texte. */
export function RulesPanel({ game, autoPlay = false }: { game: GameInfo; autoPlay?: boolean }) {
  return (
    <div>
      {game.video && (
        <video
          className="rules-video"
          src={game.video}
          controls
          playsInline
          autoPlay={autoPlay}
          preload="metadata"
        />
      )}
      <div className="card" style={{ marginTop: 12 }}>
        <div className="muted small">{game.origin}</div>
        <ul className="rules">{game.rules.map((r) => <li key={r}>{r}</li>)}</ul>
      </div>
    </div>
  );
}

/** Fenêtre par-dessus la partie, ouverte par le bouton « ? ». */
export function RulesOverlay({ game, onClose }: { game: GameInfo; onClose: () => void }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="overlay-box" onClick={(e) => e.stopPropagation()}>
        <div className="row spread" style={{ marginBottom: 10 }}>
          <b>Règles · {game.name}</b>
          <button className="icon-btn" onClick={onClose} aria-label="Fermer">✕</button>
        </div>
        <RulesPanel game={game} autoPlay />
      </div>
    </div>
  );
}
