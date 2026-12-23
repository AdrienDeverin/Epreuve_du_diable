import { useEffect, useRef, useState } from 'react';
import { createRng } from '../../core/rng';
import type { GameSettings } from '../../core/types';
import { GameFooter } from '../../ui/GameFooter';
import { useLog } from '../../ui/useLog';
import { createPuzzle } from './ai';
import { CELLS, initialState, isFull, isLegal, LINES, lineStatus, lineSum, play, SIZE, type Line, type Move } from './rules';

type Props = { settings: GameSettings; onRestart: () => void };

const ROWS = LINES.slice(0, SIZE);
const COLUMNS = LINES.slice(SIZE, 2 * SIZE);
const DIAGONALS = LINES.slice(2 * SIZE);
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function CarreView({ settings, onRestart }: Props) {
  const { log, add } = useLog();
  const [state, setState] = useState(() => initialState(createPuzzle(createRng(settings.seed), settings.difficulty)));
  // On choisit d'abord la case ou d'abord le nombre, dans l'ordre qu'on veut
  const [cell, setCell] = useState<number | null>(null);
  const [number, setNumber] = useState<number | null>(null);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [showSolution, setShowSolution] = useState(true);
  const start = useRef(Date.now());
  const [seconds, setSeconds] = useState(0);

  const { over, puzzle } = state;
  const board = over === 'abandon' && showSolution ? puzzle.solution : state.board;

  useEffect(() => {
    if (over) return;
    const t = setInterval(() => setSeconds(Math.floor((Date.now() - start.current) / 1000)), 500);
    return () => clearInterval(t);
  }, [over]);

  const act = (m: Move) => {
    setCell(null);
    setNumber(null);
    setConfirmQuit(false);
    if (!isLegal(state, m)) return;
    add(m);
    setState(play(state, m));
  };

  const tapCell = (i: number) => {
    if (number !== null) act({ type: 'poser', cell: i, n: number });
    else setCell(cell === i ? null : i);
  };
  const tapNumber = (n: number) => {
    if (cell !== null) act({ type: 'poser', cell, n });
    else setNumber(number === n ? null : n);
  };

  const sum = (line: Line) => (
    <div key={line.id} className={`magic-sum ${lineStatus(board, line)}`} aria-label={`Total ${line.id}`}>{lineSum(board, line)}</div>
  );
  const wrong = LINES.filter((l) => lineStatus(board, l) === 'faux').length;
  const placed = state.board.filter((n) => n !== 0).length;

  let message = 'Touche une case, puis un nombre.';
  if (cell !== null) message = 'Choisis le nombre à poser dans cette case.';
  else if (number !== null) message = `Touche la case où poser le ${number}.`;
  else if (isFull(state.board)) message = `Grille pleine, mais ${wrong} ${wrong > 1 ? 'totaux ne font' : 'total ne fait'} pas 175.`;

  return (
    <div>
      {over === 'gagne' && (
        <div className="banner win">
          Carré magique réussi en {clock(seconds)}{state.hints > 0 && `, avec ${state.hints} indice${state.hints > 1 ? 's' : ''}`} !
        </div>
      )}
      {over === 'abandon' && <div className="banner lose">{showSolution ? (puzzle.unique ? 'Voici la solution.' : 'Voici une solution possible.') : 'Voici ta grille.'}</div>}
      <div className="row spread small muted" style={{ marginBottom: 8 }}>
        <span>{placed} / {CELLS} nombres</span>
        <span>{clock(seconds)}</span>
      </div>

      <div className="magic">
        {ROWS.map((row) => [
          ...row.cells.map((i) => (
            <button
              key={i}
              className={`${state.locked[i] ? 'given' : ''} ${cell === i ? 'sel' : ''} ${number !== null && board[i] === number ? 'same' : ''}`}
              disabled={state.locked[i] || over !== null}
              aria-label={`Ligne ${Math.floor(i / SIZE) + 1}, colonne ${(i % SIZE) + 1} : ${board[i] || 'vide'}`}
              onClick={() => tapCell(i)}
            >
              {board[i] || ''}
            </button>
          )),
          sum(row),
        ])}
        {COLUMNS.map(sum)}
      </div>
      <div className="magic-diag">
        {DIAGONALS.map((d) => (
          <div key={d.id} className={`magic-sum ${lineStatus(board, d)}`}>Diagonale {d.id} {lineSum(board, d)}</div>
        ))}
      </div>

      {over === 'abandon' && (
        <button className="btn block" onClick={() => setShowSolution(!showSolution)}>{showSolution ? 'Revoir ma grille' : 'Voir la solution'}</button>
      )}
      {!over && (
        <>
          <p className="muted small center" style={{ margin: '0 0 8px' }}>{message}</p>
          <div className="magic-pad">
            {Array.from({ length: CELLS }, (_, i) => i + 1).map((n) => {
              const at = state.board.indexOf(n);
              return (
                <button
                  key={n}
                  className={`${at !== -1 ? 'used' : ''} ${number === n ? 'sel' : ''}`}
                  disabled={at !== -1 && state.locked[at]}
                  onClick={() => tapNumber(n)}
                >
                  {n}
                </button>
              );
            })}
            <button aria-label="Effacer la case" disabled={cell === null || !isLegal(state, { type: 'effacer', cell })} onClick={() => cell !== null && act({ type: 'effacer', cell })}>⌫</button>
          </div>
          <div className="magic-tools">
            <button className="btn" disabled={!isLegal(state, { type: 'annuler' })} onClick={() => act({ type: 'annuler' })}>Annuler</button>
            {puzzle.unique && (
              <button className="btn" disabled={cell === null} onClick={() => cell !== null && act({ type: 'indice', cell })}>Indice</button>
            )}
            <button className="btn" onClick={() => (confirmQuit ? act({ type: 'abandonner' }) : setConfirmQuit(true))}>
              {confirmQuit ? 'Confirmer ?' : 'Abandonner'}
            </button>
          </div>
        </>
      )}
      <GameFooter game="carre" settings={settings} log={log} onRestart={onRestart} />
    </div>
  );
}
