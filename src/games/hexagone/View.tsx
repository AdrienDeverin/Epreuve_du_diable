import { useEffect, useMemo, useRef, useState } from 'react';
import { resultFromScores } from '../../core/result';
import { createRng } from '../../core/rng';
import type { GameSettings } from '../../core/types';
import { GameFooter } from '../../ui/GameFooter';
import { useLog } from '../../ui/useLog';
import { planAiAnswer } from './ai';
import { CELLS, isCorrect, newBoard, newTargets, ROUNDS, solutions } from './rules';

type Props = { settings: GameSettings; onRestart: () => void };
type Phase = 'memo' | 'round' | 'reveal' | 'end';

const MEMO_SECONDS = 60;
const ROUND_SECONDS = 40;
const SIZE = 40;

function hexPoints(cx: number, cy: number, r: number) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 30);
    return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
  }).join(' ');
}
const pos = (q: number, r: number) => ({ x: SIZE * Math.sqrt(3) * (q + r / 2), y: SIZE * 1.5 * r });

export function HexagoneView({ settings, onRestart }: Props) {
  const vsAi = settings.mode === 'ia';
  const { log, add } = useLog();
  const setup = useMemo(() => {
    const rng = createRng(settings.seed);
    const board = newBoard(rng);
    return { board, targets: newTargets(board, rng) };
  }, [settings.seed]);
  const aiRng = useMemo(() => createRng(settings.seed + 1), [settings.seed]);
  const { board, targets } = setup;

  const [phase, setPhase] = useState<Phase>('memo');
  const [round, setRound] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [me, setMe] = useState(0);
  const [aiScore, setAiScore] = useState(0);
  const [lockedMe, setLockedMe] = useState(false);
  const [lockedAi, setLockedAi] = useState(false);
  const [message, setMessage] = useState('');
  const [shown, setShown] = useState<number[]>([]); // cases dévoilées à la fin d'une manche
  const plan = useRef(planAiAnswer(settings.difficulty, aiRng));

  // Chronomètre de la phase en cours
  useEffect(() => {
    if (phase !== 'memo' && phase !== 'round') return;
    const start = Date.now() - elapsed * 1000;
    const id = setInterval(() => setElapsed((Date.now() - start) / 1000), 100);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, round]);

  const target = targets[round];
  const endRound = (msg: string) => {
    const sol = solutions(board, target)[0];
    setShown(sol);
    setMessage(msg);
    setPhase('reveal');
  };

  // Mémorisation terminée au bout du temps imparti
  useEffect(() => {
    if (phase === 'memo' && elapsed >= MEMO_SECONDS) startRound(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, elapsed]);

  // L'IA buzze à son heure ; la manche s'arrête à la fin du temps
  useEffect(() => {
    if (phase !== 'round') return;
    if (vsAi && !lockedAi && elapsed >= plan.current.delay) {
      setLockedAi(true);
      add({ round, who: 'ia', correct: plan.current.correct, t: Math.round(elapsed * 10) / 10 });
      if (plan.current.correct) {
        setAiScore((s) => s + 1);
        endRound("L'IA a trouvé avant toi.");
        return;
      }
      setAiScore((s) => s - 1);
      setMessage("L'IA s'est trompée (−1).");
      if (lockedMe) endRound('Personne n\u2019a trouvé.');
      return;
    }
    if (elapsed >= ROUND_SECONDS) endRound('Temps écoulé.');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed, phase]);

  function startRound(r: number) {
    setRound(r);
    setElapsed(0);
    setSelected([]);
    setLockedMe(false);
    setLockedAi(false);
    setShown([]);
    setMessage('');
    plan.current = planAiAnswer(settings.difficulty, aiRng);
    setPhase('round');
  }

  const tap = (id: number) => {
    if (phase !== 'round' || lockedMe) return;
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length < 3 ? [...s, id] : s));
  };

  const validate = () => {
    const ok = isCorrect(board, selected, target);
    add({ round, who: 'joueur', cells: selected, correct: ok, t: Math.round(elapsed * 10) / 10 });
    if (ok) {
      setMe((s) => s + 1);
      setShown(selected);
      setMessage('Bonne réponse (+1) !');
      setPhase('reveal');
      return;
    }
    setMe((s) => s - 1);
    setLockedMe(true);
    setSelected([]);
    if (!vsAi || lockedAi) endRound('Mauvaise réponse (−1).');
    else setMessage("Mauvaise réponse (−1). L'IA peut encore répondre…");
  };

  const next = () => (round + 1 >= ROUNDS ? setPhase('end') : startRound(round + 1));

  const reveal = phase === 'memo' || phase === 'end';
  const timeLeft = phase === 'memo' ? MEMO_SECONDS - elapsed : ROUND_SECONDS - elapsed;
  const total = phase === 'memo' ? MEMO_SECONDS : ROUND_SECONDS;

  return (
    <div>
      <div className="score">
        <div><span className="muted small">Toi</span><b>{me}</b></div>
        {vsAi && <div><span className="muted small">IA</span><b>{aiScore}</b></div>}
        <div><span className="muted small">Manche</span><b>{Math.min(round + 1, ROUNDS)}/{ROUNDS}</b></div>
      </div>

      {phase === 'memo' && <div className="banner">Mémorise les nombres ({Math.ceil(timeLeft)} s)</div>}
      {(phase === 'round' || phase === 'reveal') && (
        <div style={{ margin: '10px 0' }}>
          <div className="muted small center">Trouve 3 cases alignées dont la somme fait</div>
          <div className="target">{target}</div>
        </div>
      )}
      {(phase === 'memo' || phase === 'round') && (
        <div className="bar"><div style={{ width: `${Math.max(0, (timeLeft / total) * 100)}%` }} /></div>
      )}
      {phase === 'end' && (
        <div className={`banner ${!vsAi || me > aiScore ? 'win' : me === aiScore ? '' : 'lose'}`}>
          {vsAi ? (me > aiScore ? 'Victoire !' : me === aiScore ? 'Égalité.' : 'Défaite.') : `Score final : ${me}`}
        </div>
      )}

      <div className="hexwrap">
        <svg viewBox="-190 -165 380 330">
          {CELLS.map((c) => {
            const { x, y } = pos(c.q, c.r);
            const isSel = selected.includes(c.id);
            const isShown = shown.includes(c.id);
            const cls = isShown ? 'hex good' : isSel ? 'hex sel' : 'hex';
            return (
              <g key={c.id} onClick={() => tap(c.id)}>
                <polygon className={cls} points={hexPoints(x, y, SIZE - 2)} />
                {(reveal || isShown) && <text className="hextext" x={x} y={y}>{board[c.id]}</text>}
              </g>
            );
          })}
        </svg>
      </div>

      {message && <div className="banner">{message}</div>}
      {phase === 'memo' && <button className="btn primary block" onClick={() => startRound(0)}>J'ai mémorisé</button>}
      {phase === 'round' && (
        <button className="btn primary block" disabled={selected.length !== 3 || lockedMe} onClick={validate}>
          Valider ({selected.length}/3)
        </button>
      )}
      {phase === 'reveal' && <button className="btn primary block" onClick={next}>{round + 1 >= ROUNDS ? 'Voir le résultat' : 'Manche suivante'}</button>}

      <GameFooter game="hexagone" settings={settings} log={log} onRestart={onRestart} result={phase === 'end' ? resultFromScores(me, [aiScore]) : null} />
    </div>
  );
}
