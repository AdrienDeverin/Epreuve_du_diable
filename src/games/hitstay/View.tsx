import { useEffect, useMemo, useState } from 'react';
import { createRng } from '../../core/rng';
import type { GameSettings } from '../../core/types';
import { GameFooter } from '../../ui/GameFooter';
import { useLog } from '../../ui/useLog';
import { resultFromScores } from '../../core/result';
import { botBet, botHits } from './ai';
import { bustChance, hit, initialState, MAX_BET, placeBet, ranking, ROUNDS, startRound, stay, total, type State } from './rules';

type Props = { settings: GameSettings; onRestart: () => void };

export function HitStayView({ settings, onRestart }: Props) {
  const duo = settings.mode === 'duo';
  const rng = useMemo(() => createRng(settings.seed), [settings.seed]);
  const { log, add } = useLog();
  const [state, setState] = useState<State>(() =>
    startRound(initialState(duo
      ? [{ name: 'Joueur 1', human: true }, { name: 'Joueur 2', human: true }, { name: 'Méphisto', human: false }]
      : [{ name: 'Toi', human: true }, { name: 'Méphisto', human: false }, { name: 'Lilith', human: false }]), createRng(settings.seed))
  );

  const current = state.players[state.turn];
  const botTurn = (state.phase === 'mise' || state.phase === 'jeu') && current && !current.human;

  // Les bots jouent seuls, avec un petit délai pour suivre
  useEffect(() => {
    if (!botTurn) return;
    const t = setTimeout(() => {
      const s = state;
      if (s.phase === 'mise') {
        const b = botBet(s, settings.difficulty, rng);
        add({ r: s.round, p: s.turn, mise: b });
        setState(placeBet(s, b));
        return;
      }
      const h = botHits(s, settings.difficulty, rng);
      add({ r: s.round, p: s.turn, action: h ? 'hit' : 'stay' });
      setState(h ? hit(s) : stay(s));
    }, 650);
    return () => clearTimeout(t);
  }, [botTurn, state, settings.difficulty, rng, add]);

  const act = (fn: (s: State) => State, entry: object) => { add({ r: state.round, p: state.turn, ...entry }); setState(fn(state)); };
  const meName = duo ? current?.name : 'Toi';

  return (
    <div>
      <div className="row spread" style={{ margin: '4px 0 8px' }}>
        <span className="muted">Manche <b style={{ color: 'var(--text)' }}>{state.round}</b> / {ROUNDS}</span>
        <span className="muted">Pot : <b style={{ color: 'var(--text)' }}>{state.pot}</b> jetons</span>
      </div>
      <div className="card center" style={{ padding: '10px' }}>
        <div className="muted small">Dé : {state.die} → limite de la manche</div>
        <div className="target">{state.limit}</div>
      </div>

      <div className="players">
        {state.players.map((p, i) => {
          const t = total(p);
          const active = i === state.turn && (state.phase === 'mise' || state.phase === 'jeu');
          const won = state.winners.includes(i) && state.phase !== 'mise' && state.phase !== 'jeu';
          return (
            <div key={p.name} className={`card player ${active ? 'me' : ''}`} style={{ marginBottom: 0, opacity: p.status === 'out' ? 0.4 : 1 }}>
              <span className="name">{p.name} <span className="muted small">· {p.chips} jetons{p.bet ? ` · mise ${p.bet}` : ''}</span></span>
              <span className="wins" style={{ color: p.status === 'bust' ? 'var(--red-soft)' : won ? 'var(--green)' : undefined }}>
                {p.status === 'out' ? '—' : t}
              </span>
              <div className="cards">
                {p.cards.map((c, k) => <span key={k} className={`chip ${won ? 'won' : ''}`}>{c}</span>)}
                <span className="muted small" style={{ marginLeft: 6, alignSelf: 'center' }}>
                  {p.status === 'bust' ? 'Dépassé' : p.status === 'stay' ? 'Stay' : p.status === 'out' ? 'Éliminé' : ''}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {state.phase === 'mise' && current?.human && (
        <div className="card" style={{ marginTop: 12 }}>
          <b>{meName} : mise en plus ?</b>
          <p className="muted small" style={{ margin: '4px 0 8px' }}>Ta première carte : {current.cards[0]}. La mise va dans le pot.</p>
          <div className="row">
            {Array.from({ length: Math.min(MAX_BET, current.chips) + 1 }, (_, b) => (
              <button key={b} className="btn" style={{ flex: 1 }} onClick={() => act((s) => placeBet(s, b), { mise: b })}>{b}</button>
            ))}
          </div>
        </div>
      )}
      {state.phase === 'jeu' && current?.human && (
        <div className="card" style={{ marginTop: 12 }}>
          <b>{meName} : {total(current)} sur {state.limit}</b>
          <p className="muted small" style={{ margin: '4px 0 8px' }}>
            Risque de dépasser avec une carte de plus : {Math.round(bustChance(state, state.turn) * 100)} %
          </p>
          <div className="row">
            <button className="btn primary" style={{ flex: 1 }} onClick={() => act(hit, { action: 'hit' })}>Hit (carte)</button>
            <button className="btn" style={{ flex: 1 }} onClick={() => act(stay, { action: 'stay' })}>Stay (stop)</button>
          </div>
        </div>
      )}
      {botTurn && <div className="banner">{current.name} réfléchit…</div>}
      {state.phase === 'fin-manche' && (
        <>
          <div className="banner">
            {state.winners.length ? `${state.winners.map((i) => state.players[i].name).join(' et ')} remporte${state.winners.length > 1 ? 'nt' : ''} le pot.` : 'Tout le monde a dépassé : le pot reste pour la manche suivante.'}
          </div>
          <button className="btn primary block" onClick={() => setState(startRound(state, rng))}>Manche suivante</button>
        </>
      )}
      {state.phase === 'fin' && (() => {
        const top = ranking(state)[0];
        const iWin = duo ? true : top.human;
        return <div className={`banner ${iWin ? 'win' : 'lose'}`}>{duo ? `${top.name} gagne avec ${top.chips} jetons.` : top.human ? `Victoire ! ${top.chips} jetons.` : `Défaite : ${top.name} finit avec ${top.chips} jetons.`}</div>;
      })()}
      <GameFooter game="hitstay" settings={settings} log={log} onRestart={onRestart} result={state.phase === 'fin' ? resultFromScores(state.players[0].chips, state.players.slice(1).map((p) => p.chips)) : null} />
    </div>
  );
}
