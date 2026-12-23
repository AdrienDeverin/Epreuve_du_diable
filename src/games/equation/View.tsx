import { useEffect, useMemo, useState } from 'react';
import { createRng } from '../../core/rng';
import type { GameSettings } from '../../core/types';
import { GameFooter } from '../../ui/GameFooter';
import { useLog } from '../../ui/useLog';
import { resultFromScores } from '../../core/result';
import { botBet, botDeclare } from './ai';
import { bet, declare, initialState, MAX_BET, parse, ranking, ROUNDS, startRound, type Declare, type Op, type Player, type State } from './rules';

type Props = { settings: GameSettings; onRestart: () => void };
const SHOW: Record<Op, string> = { '+': '+', '-': '−', '*': '×', '/': '÷' };
const fmt = (v: number | undefined) => (v === undefined ? '—' : Number.isInteger(v) ? String(v) : v.toFixed(2));

/** Construction d'une équation en touchant les cartes : chiffre, opération, chiffre… */
function Builder({ p, label, onDone }: { p: Player; label: string; onDone: (eq: string) => void }) {
  const [nums, setNums] = useState<number[]>([]); // indices des chiffres utilisés
  const [ops, setOps] = useState<number[]>([]);
  const tokens: string[] = [];
  nums.forEach((n, k) => { tokens.push(String(p.numbers[n])); if (k < ops.length) tokens.push(p.ops[ops[k]]); });
  const eq = tokens.join('');
  const wantNumber = nums.length === ops.length;
  const complete = nums.length === p.numbers.length && ops.length === p.ops.length;
  const value = complete ? parse(eq, p)?.value : undefined;
  return (
    <div className="card" style={{ marginTop: 10 }}>
      <b>{label}</b>
      <div className="big center" style={{ margin: '8px 0', minHeight: 40 }}>
        {tokens.map((t) => (/\d/.test(t) ? t : ` ${SHOW[t as Op]} `)).join('') || '…'}
        {complete && <span style={{ color: 'var(--red-soft)' }}> = {fmt(value)}</span>}
      </div>
      <div className="row" style={{ justifyContent: 'center' }}>
        {p.numbers.map((n, i) => (
          <button key={`n${i}`} className="btn" style={{ minWidth: 52 }} disabled={!wantNumber || nums.includes(i)} onClick={() => setNums([...nums, i])}>{n}</button>
        ))}
      </div>
      <div className="row" style={{ justifyContent: 'center', marginTop: 6 }}>
        {p.ops.map((o, i) => (
          <button key={`o${i}`} className="btn" style={{ minWidth: 52 }} disabled={wantNumber || ops.includes(i) || nums.length === 0} onClick={() => setOps([...ops, i])}>{SHOW[o]}</button>
        ))}
      </div>
      <div className="row" style={{ marginTop: 8 }}>
        <button className="btn" style={{ flex: 1 }} onClick={() => { setNums([]); setOps([]); }}>Effacer</button>
        <button className="btn primary" style={{ flex: 1 }} disabled={!complete || value === undefined} onClick={() => onDone(eq)}>Valider</button>
      </div>
      {complete && value === undefined && <p className="small" style={{ color: 'var(--red-soft)' }}>Division par zéro : change l'ordre.</p>}
    </div>
  );
}

export function EquationView({ settings, onRestart }: Props) {
  const duo = settings.mode === 'duo';
  const rng = useMemo(() => createRng(settings.seed + 1), [settings.seed]);
  const { log, add } = useLog();
  const [state, setState] = useState<State>(() => startRound(initialState(duo
    ? [{ name: 'Joueur 1', human: true }, { name: 'Joueur 2', human: true }, { name: 'Méphisto', human: false }]
    : [{ name: 'Toi', human: true }, { name: 'Méphisto', human: false }, { name: 'Lilith', human: false }]), createRng(settings.seed)));
  const [side, setSide] = useState<Declare | null>(null);
  const [eqHaut, setEqHaut] = useState<string | undefined>();

  const cur = state.players[state.turn];
  const acting = state.phase === 'mise1' || state.phase === 'mise2' || state.phase === 'annonce';
  const botTurn = acting && cur && !cur.human;

  useEffect(() => {
    if (!botTurn) return;
    const t = setTimeout(() => {
      if (state.phase === 'annonce') {
        const d = botDeclare(state, settings.difficulty, rng);
        add({ r: state.round, p: state.turn, annonce: d });
        setState(declare(state, d.d, d.eqHaut, d.eqBas));
      } else {
        const b = botBet(state, settings.difficulty, rng);
        add({ r: state.round, p: state.turn, mise: b });
        setState(bet(state, b, rng));
      }
    }, 700);
    return () => clearTimeout(t);
  }, [botTurn, state, settings.difficulty, rng, add]);

  const finishDeclare = (d: Declare, h?: string, b?: string) => {
    add({ r: state.round, p: state.turn, annonce: { d, h, b } });
    setState(declare(state, d, h, b));
    setSide(null);
    setEqHaut(undefined);
  };

  const last = state.last;
  const label = { haut: 'Haut (20)', bas: 'Bas (1)', deux: 'Les deux' };

  return (
    <div>
      <div className="row spread" style={{ margin: '4px 0 8px' }}>
        <span className="muted">Manche <b style={{ color: 'var(--text)' }}>{state.round}</b> / {ROUNDS}</span>
        <span className="muted">Pot : <b style={{ color: 'var(--text)' }}>{state.pot}</b></span>
      </div>
      <div className="players">
        {state.players.map((p, i) => {
          const v = last?.values[i];
          const won = last && (last.haut.includes(i) || last.bas.includes(i));
          return (
            <div key={p.name} className={`card player ${acting && i === state.turn ? 'me' : ''}`} style={{ marginBottom: 0, opacity: p.out ? 0.4 : 1 }}>
              <span className="name">{p.name} <span className="muted small">· {p.chips} jetons{p.declare && !acting ? ` · ${label[p.declare]}` : ''}</span></span>
              <span className="wins" style={{ color: won ? 'var(--green)' : undefined }}>{won ? 'gagne' : ''}</span>
              <div className="cards">
                {p.numbers.map((n, k) => <span key={`n${k}`} className="chip">{n}</span>)}
                {p.ops.map((o, k) => <span key={`o${k}`} className="chip" style={{ color: 'var(--red-soft)' }}>{SHOW[o]}</span>)}
              </div>
              {last && !acting && (p.eqHaut || p.eqBas) && (
                <div className="muted small" style={{ gridColumn: '1 / -1' }}>
                  {p.eqHaut && `${p.eqHaut.replace(/[*/-]/g, (m) => SHOW[m as Op])} = ${fmt(v?.haut)}`}
                  {p.eqHaut && p.eqBas && ' · '}
                  {p.eqBas && `${p.eqBas.replace(/[*/-]/g, (m) => SHOW[m as Op])} = ${fmt(v?.bas)}`}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {(state.phase === 'mise1' || state.phase === 'mise2') && cur?.human && (
        <div className="card" style={{ marginTop: 10 }}>
          <b>{cur.name} : mise en plus ? {state.phase === 'mise1' ? '(un 4e chiffre arrive ensuite)' : ''}</b>
          <div className="row" style={{ marginTop: 8 }}>
            {Array.from({ length: Math.min(MAX_BET, cur.chips) + 1 }, (_, b) => (
              <button key={b} className="btn" style={{ flex: 1 }} onClick={() => { add({ r: state.round, p: state.turn, mise: b }); setState(bet(state, b, rng)); }}>{b}</button>
            ))}
          </div>
        </div>
      )}
      {state.phase === 'annonce' && cur?.human && !side && (
        <div className="card" style={{ marginTop: 10 }}>
          <b>{cur.name} : que vises-tu ?</b>
          <div className="row" style={{ marginTop: 8 }}>
            <button className="btn" style={{ flex: 1 }} onClick={() => setSide('haut')}>Haut : 20</button>
            <button className="btn" style={{ flex: 1 }} onClick={() => setSide('bas')}>Bas : 1</button>
            <button className="btn" style={{ flex: 1 }} onClick={() => setSide('deux')}>Les deux</button>
          </div>
          <p className="muted small" style={{ margin: '6px 0 0' }}>« Les deux » : il faut gagner seul des deux côtés, sinon tu ne gagnes rien.</p>
        </div>
      )}
      {state.phase === 'annonce' && cur?.human && side === 'haut' && <Builder key="h" p={cur} label="Ton équation la plus proche de 20" onDone={(e) => finishDeclare('haut', e)} />}
      {state.phase === 'annonce' && cur?.human && side === 'bas' && <Builder key="b" p={cur} label="Ton équation la plus proche de 1" onDone={(e) => finishDeclare('bas', undefined, e)} />}
      {state.phase === 'annonce' && cur?.human && side === 'deux' && !eqHaut && <Builder key="dh" p={cur} label="1re équation : la plus proche de 20" onDone={setEqHaut} />}
      {state.phase === 'annonce' && cur?.human && side === 'deux' && eqHaut && <Builder key="db" p={cur} label="2e équation : la plus proche de 1" onDone={(e) => finishDeclare('deux', eqHaut, e)} />}
      {botTurn && <div className="banner">{cur.name} réfléchit…</div>}

      {state.phase === 'fin-manche' && last && (
        <>
          <div className="banner">
            Haut : {last.haut.map((i) => state.players[i].name).join(', ') || 'personne'} · Bas : {last.bas.map((i) => state.players[i].name).join(', ') || 'personne'}
          </div>
          <button className="btn primary block" onClick={() => setState(startRound(state, rng))}>Manche suivante</button>
        </>
      )}
      {state.phase === 'fin' && (() => {
        const top = ranking(state)[0];
        return <div className={`banner ${duo || top.human ? 'win' : 'lose'}`}>{duo ? `${top.name} gagne avec ${top.chips} jetons.` : top.human ? `Victoire avec ${top.chips} jetons !` : `Défaite : ${top.name} finit avec ${top.chips} jetons.`}</div>;
      })()}
      <GameFooter game="equation" settings={settings} log={log} onRestart={onRestart} result={state.phase === 'fin' ? resultFromScores(state.players[0].chips, state.players.slice(1).map((p) => p.chips)) : null} />
    </div>
  );
}
