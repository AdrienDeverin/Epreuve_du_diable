import { useEffect, useMemo, useState } from 'react';
import { createRng } from '../../core/rng';
import type { GameSettings } from '../../core/types';
import { GameFooter } from '../../ui/GameFooter';
import { useLog } from '../../ui/useLog';
import { aiCube } from './ai';
import { CUBES, gameOver, initialState, matchOver, nextGame, playCube, SHADE_LABEL, shadeOf, toPlay, type State } from './rules';

type Props = { settings: GameSettings; onRestart: () => void };
const SHADE_COLOR = { clair: '#e8c9d2', moyen: '#b0607a', fonce: '#5a1426' } as const;

function Cube({ v, hidden, small, onClick, disabled }: { v: number; hidden?: boolean; small?: boolean; onClick?: () => void; disabled?: boolean }) {
  const shade = shadeOf(v);
  const s = small ? 34 : 54;
  return (
    <button onClick={onClick} disabled={disabled} style={{
      width: s, height: s, borderRadius: 10, border: '2px solid #3b2732', background: SHADE_COLOR[shade],
      color: shade === 'clair' ? '#1b0d12' : '#fff', fontWeight: 900, fontSize: small ? 15 : 22, opacity: disabled ? 0.25 : 1, padding: 0,
    }}>{hidden ? '?' : v}</button>
  );
}

export function GradationView({ settings, onRestart }: Props) {
  const vsAi = settings.mode === 'ia';
  const rng = useMemo(() => createRng(settings.seed), [settings.seed]);
  const { log, add } = useLog();
  const [state, setState] = useState<State>(initialState);
  const [handoff, setHandoff] = useState(false); // duo : écran « passe le téléphone »

  const player = toPlay(state);
  const done = gameOver(state);
  const aiTurn = vsAi && player === 1 && !done;
  const name = (p: 0 | 1) => (vsAi ? (p === 0 ? 'Toi' : 'IA') : `Joueur ${p + 1}`);

  const play = (cube: number) => {
    add({ g: state.game, r: state.round, p: player, cube });
    const next = playCube(state, cube);
    setState(next);
    if (!vsAi && next.pending !== null) setHandoff(true);
  };

  useEffect(() => {
    if (!aiTurn) return;
    const t = setTimeout(() => play(aiCube(state, settings.difficulty, rng)), 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiTurn, state]);

  const last = state.history[state.history.length - 1];
  const mOver = matchOver(state);

  if (handoff) {
    return (
      <div>
        <div className="card center" style={{ padding: 30 }}>
          <div className="big">Passe le téléphone</div>
          <p className="muted">à {name(toPlay(state))}</p>
          <button className="btn primary block" onClick={() => setHandoff(false)}>Je suis {name(toPlay(state))}</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="score">
        {([0, 1] as const).map((p) => (
          <div key={p} className={player === p && !done ? 'active' : ''}>
            <span className="muted small">{name(p)}</span>
            <b>{state.wins[p]} manche{state.wins[p] > 1 ? 's' : ''}</b>
            <span className="muted small">{state.games[p]} partie{state.games[p] > 1 ? 's' : ''} gagnée{state.games[p] > 1 ? 's' : ''}</span>
          </div>
        ))}
      </div>
      <div className="row spread" style={{ margin: '8px 0' }}>
        <span className="muted">Partie {state.game} · manche {Math.min(state.round, 7)}/7</span>
        <span className="muted small">2 parties gagnantes</span>
      </div>

      {/* Cubes restants de l'adversaire : on voit seulement leur teinte */}
      {([1, 0] as const).map((p) => {
        const isMe = vsAi ? p === 0 : p === player;
        return (
          <div key={p} className="card" style={{ marginBottom: 8 }}>
            <div className="muted small" style={{ marginBottom: 6 }}>{name(p)} : {isMe ? 'tes cubes' : 'cubes restants (teinte seulement)'}</div>
            <div className="row" style={{ gap: 6 }}>
              {CUBES.map((c) => {
                const has = state.hands[p].includes(c);
                if (isMe) return <Cube key={c} v={c} disabled={!has || done || player !== p || aiTurn} onClick={() => play(c)} />;
                return has ? <Cube key={c} v={c} hidden small /> : null;
              })}
            </div>
          </div>
        );
      })}

      {state.pending !== null && !done && (
        <div className="banner">
          {name(state.first)} a posé un cube <b>{SHADE_LABEL[shadeOf(state.pending)]}</b>.
          {player === 0 || !vsAi ? ' À toi de répondre.' : ''}
        </div>
      )}
      {state.pending === null && !done && <div className="banner">{aiTurn ? "L'IA choisit son cube…" : `${name(player)} pose en premier : choisis un cube.`}</div>}
      {last && (
        <div className="card center">
          <div className="muted small">Dernière manche</div>
          <div className="row" style={{ justifyContent: 'center', gap: 16, marginTop: 6 }}>
            <div><Cube v={last.cubes[0]} /><div className="small">{name(0)}</div></div>
            <div className="big" style={{ alignSelf: 'center' }}>{last.winner === null ? '=' : last.winner === 0 ? '>' : '<'}</div>
            <div><Cube v={last.cubes[1]} /><div className="small">{name(1)}</div></div>
          </div>
        </div>
      )}
      {done && !mOver && (
        <button className="btn primary block" onClick={() => setState(nextGame(state))}>
          {state.wins[0] === state.wins[1] ? 'Partie nulle : rejouer' : `${name(state.wins[0] > state.wins[1] ? 0 : 1)} gagne la partie : suivante`}
        </button>
      )}
      {mOver && (
        <div className={`banner ${!vsAi || state.games[0] >= 2 ? 'win' : 'lose'}`}>
          {vsAi ? (state.games[0] >= 2 ? 'Victoire du match !' : "L'IA gagne le match.") : `${name(state.games[0] >= 2 ? 0 : 1)} gagne le match !`}
        </div>
      )}
      <p className="muted small">Le plus grand cube gagne la manche, sauf le 1 qui bat le 7. Celui qui répond voit la teinte du cube posé.</p>
      <GameFooter game="gradation" settings={settings} log={log} onRestart={onRestart} result={mOver ? (state.games[0] >= 2 ? 'victoire' : 'defaite') : null} />
    </div>
  );
}
