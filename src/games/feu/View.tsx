import { useEffect, useMemo, useState } from 'react';
import { createRng } from '../../core/rng';
import type { GameSettings } from '../../core/types';
import { GameFooter } from '../../ui/GameFooter';
import { useLog } from '../../ui/useLog';
import { aiGuess } from './ai';
import { isSolved, niceEquations, keyboardColors, LENGTH, score, whyInvalid, type Attempt } from './rules';

type Props = { settings: GameSettings; onRestart: () => void };

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '+', '-', '*', '/', '='];
const show = (ch: string) => (ch === '*' ? '×' : ch === '/' ? '÷' : ch);

function Row({ text, colors, cursor }: { text: string; colors?: string[]; cursor?: boolean }) {
  return (
    <div className="eq-row">
      {Array.from({ length: LENGTH }, (_, i) => (
        <div key={i} className={`tile ${colors?.[i] ?? ''} ${cursor && i === text.length ? 'cursor' : ''}`}>
          {show(text[i] ?? '')}
        </div>
      ))}
    </div>
  );
}

/** Saisie d'une équation au clavier de l'appli. */
function EquationInput({ onSubmit, attempts, label, disabled }: {
  onSubmit: (eq: string) => string | null; attempts: Attempt[]; label: string; disabled?: boolean;
}) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const colors = keyboardColors(attempts);
  const press = (k: string) => { setError(null); setText((t) => (t.length < LENGTH ? t + k : t)); };
  const submit = () => {
    const err = onSubmit(text);
    if (err) setError(err); else setText('');
  };
  return (
    <div>
      <Row text={text} cursor />
      {error && <p className="small" style={{ color: 'var(--red-soft)' }}>{error}</p>}
      <div className="keyboard">
        {KEYS.map((k) => (
          <button key={k} className={`key ${colors[k] ?? ''}`} disabled={disabled} onClick={() => press(k)}>{show(k)}</button>
        ))}
        <button className="key wide" disabled={disabled} onClick={() => { setError(null); setText((t) => t.slice(0, -1)); }}>⌫ Effacer</button>
        <button className="key wide" disabled={disabled || text.length !== LENGTH} style={{ gridColumn: 'span 3', background: 'var(--red)' }} onClick={submit}>{label}</button>
      </div>
    </div>
  );
}

export function FeuView({ settings, onRestart }: Props) {
  // Deux générateurs : un pour la mise en place, un pour l'IA (la mise en place reste identique d'une fois sur l'autre)
  const rng = useMemo(() => createRng(settings.seed + 1), [settings.seed]);
  const { log, add } = useLog();
  const vsAi = settings.mode === 'ia';

  // Équation à trouver par le joueur (choisie par l'appli / l'IA)
  const [secret] = useState(() => createRng(settings.seed).pick(niceEquations()));
  // Équation du joueur, que l'IA doit trouver (mode duel)
  const [mySecret, setMySecret] = useState<string | null>(vsAi ? null : '');
  const [mine, setMine] = useState<Attempt[]>([]);
  const [ai, setAi] = useState<Attempt[]>([]);
  const [aiThinking, setAiThinking] = useState(false);

  const iWon = mine.length > 0 && isSolved(mine[mine.length - 1].colors);
  const aiWon = ai.length > 0 && isSolved(ai[ai.length - 1].colors);
  const over = iWon || aiWon;

  // Tour de l'IA : juste après chaque proposition du joueur
  useEffect(() => {
    if (!vsAi || !mySecret || over || mine.length === 0 || ai.length >= mine.length) return;
    setAiThinking(true);
    const t = setTimeout(() => {
      const g = aiGuess(ai, settings.difficulty, rng);
      const a = { guess: g, colors: score(g, mySecret) };
      add({ who: 'ia', guess: g });
      setAi((prev) => [...prev, a]);
      setAiThinking(false);
    }, 700);
    return () => clearTimeout(t);
  }, [mine.length, ai, vsAi, mySecret, over, settings.difficulty, rng, add]);

  const guess = (eq: string) => {
    const err = whyInvalid(eq);
    if (err) return err;
    add({ who: 'joueur', guess: eq });
    setMine((prev) => [...prev, { guess: eq, colors: score(eq, secret) }]);
    return null;
  };

  if (vsAi && !mySecret) {
    return (
      <div>
        <div className="card">
          <b>Choisis ton équation secrète</b>
          <p className="muted small">L'IA va essayer de la deviner pendant que tu cherches la sienne.</p>
        </div>
        <EquationInput attempts={[]} label="Valider mon secret" onSubmit={(eq) => {
          const err = whyInvalid(eq);
          if (!err) { add({ who: 'joueur', secret: eq }); setMySecret(eq); }
          return err;
        }} />
        <button className="btn block" style={{ marginTop: 10 }} onClick={() => setMySecret(rng.pick(niceEquations()))}>
          Au hasard
        </button>
      </div>
    );
  }

  return (
    <div>
      {vsAi && <p className="muted small">Ton secret : <b>{mySecret!.split('').map(show).join('')}</b></p>}
      {over && (
        <div className={`banner ${iWon ? 'win' : 'lose'}`}>
          {iWon ? `Trouvé en ${mine.length} essai${mine.length > 1 ? 's' : ''} !` : `L'IA a trouvé ton équation. La sienne était ${secret.split('').map(show).join('')}`}
        </div>
      )}
      <div className="card">
        <div className="row spread"><b>Équation à trouver</b><span className="muted small">{mine.length} essai(s)</span></div>
        <div style={{ marginTop: 8 }}>
          {mine.map((a, i) => <Row key={i} text={a.guess} colors={a.colors} />)}
        </div>
      </div>
      {!over && <EquationInput attempts={mine} label="Proposer" onSubmit={guess} disabled={aiThinking} />}
      {vsAi && (
        <div className="card mini" style={{ marginTop: 12 }}>
          <div className="row spread"><b>L'IA cherche ton équation</b><span className="muted small">{aiThinking ? 'réfléchit…' : `${ai.length} essai(s)`}</span></div>
          <div style={{ marginTop: 8 }}>
            {ai.map((a, i) => <Row key={i} text={a.guess} colors={a.colors} />)}
          </div>
        </div>
      )}
      <GameFooter game="feu" settings={settings} log={log} onRestart={onRestart} result={iWon ? 'victoire' : aiWon ? 'defaite' : null} />
    </div>
  );
}
