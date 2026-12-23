import { useMemo, useState } from 'react';
import { createRng } from '../../core/rng';
import type { GameSettings } from '../../core/types';
import { GameFooter } from '../../ui/GameFooter';
import { useLog } from '../../ui/useLog';
import { botCard, profilesFor, PROFILES } from './ai';
import { CARDS, eliminated, initialState, isOver, playRound, ranking, ROUNDS, type State } from './rules';

type Props = { settings: GameSettings; onRestart: () => void };

const BOT_NAMES = ['Méphisto', 'Lilith', 'Belzé', 'Astaroth'];

export function UniqueView({ settings, onRestart }: Props) {
  const rng = useMemo(() => createRng(settings.seed), [settings.seed]);
  const profiles = useMemo(() => profilesFor(settings.difficulty, BOT_NAMES.length, createRng(settings.seed + 7)), [settings]);
  const { log, add } = useLog();
  const [state, setState] = useState<State>(() => initialState(['Toi', ...BOT_NAMES], 0));
  const lastRound = state.history[state.history.length - 1];
  const over = isOver(state);

  const choose = (card: number) => {
    const cards = state.players.map((p, i) => (p.isHuman ? card : botCard(state, i, profiles[i - 1], rng)));
    add({ round: state.round, cards });
    setState(playRound(state, cards));
  };

  const elim = over ? eliminated(state) : [];
  const meOut = elim.some((p) => p.isHuman);

  return (
    <div>
      <div className="row spread" style={{ margin: '4px 0 10px' }}>
        <span className="muted">Manche <b style={{ color: 'var(--text)' }}>{Math.min(state.round, ROUNDS)}</b> / {ROUNDS}</span>
        <span className="muted small">Cartes jouées visibles de tous</span>
      </div>

      {lastRound && !over && (
        <div className="banner">
          {lastRound.winner === null
            ? 'Aucun nombre unique : personne ne marque.'
            : `${state.players[lastRound.winner].name} gagne la manche avec le ${lastRound.cards[lastRound.winner]}.`}
        </div>
      )}
      {over && (
        <div className={`banner ${meOut ? 'lose' : 'win'}`}>
          {meOut ? 'Tu es éliminé·e.' : `Tu survis ! Éliminé·e(s) : ${elim.map((p) => p.name).join(', ')}.`}
        </div>
      )}

      <div className="players">
        {(over ? ranking(state) : state.players).map((p) => {
          const i = state.players.indexOf(p);
          const played = lastRound?.cards[i];
          return (
            <div key={p.name} className={`card player ${p.isHuman ? 'me' : ''}`} style={{ marginBottom: 0 }}>
              <span className="name">
                {p.name} {!p.isHuman && <span className="muted small">· {PROFILES[profiles[i - 1]]}</span>}
              </span>
              <span className="wins">{p.wins}</span>
              <div className="cards">
                {CARDS.map((c) => {
                  const isPlayed = played === c;
                  const cls = isPlayed ? (lastRound?.winner === i ? 'won' : 'played') : p.hand.includes(c) ? '' : 'used';
                  return <span key={c} className={`chip ${cls}`}>{c}</span>;
                })}
              </div>
            </div>
          );
        })}
      </div>

      {!over && (
        <div className="card" style={{ marginTop: 12 }}>
          <b>Choisis ta carte</b>
          <div className="hand-cards">
            {CARDS.map((c) => (
              <button key={c} disabled={!state.players[0].hand.includes(c)} onClick={() => choose(c)}>{c}</button>
            ))}
          </div>
        </div>
      )}
      <p className="muted small">
        Le plus petit nombre posé par une seule personne gagne la manche. Une carte jouée revient quand tu as utilisé les 8.
        Après {ROUNDS} manches, le joueur avec le moins de victoires est éliminé.
      </p>
      <GameFooter game="unique" settings={settings} log={log} onRestart={onRestart} result={over ? (meOut ? 'defaite' : 'victoire') : null} />
    </div>
  );
}
