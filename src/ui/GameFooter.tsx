import { useContext, useEffect, useState } from 'react';
import { buildReport, copyText, reportToText } from '../core/report';
import type { GameResult, GameSettings } from '../core/types';
import { MatchContext } from './MatchContext';

type Props = {
  game: string;
  settings: GameSettings;
  log: unknown[];
  onRestart: () => void;
  /** Issue de la partie pour le joueur, null tant qu'elle n'est pas finie. Obligatoire pour un jeu de la campagne. */
  result?: GameResult | null;
};

/** Bas d'écran commun : rejouer, et copier un rapport à coller dans une issue GitLab. */
export function GameFooter({ game, settings, log, onRestart, result }: Props) {
  const match = useContext(MatchContext);
  const [toast, setToast] = useState<string | null>(null);

  // En campagne, le résultat est enregistré dès la fin de la partie, avant même de toucher « Continuer »
  useEffect(() => {
    if (match && result) match.onResult(result);
  }, [match, result]);

  const copy = async () => {
    const report = buildReport({ game, seed: settings.seed, mode: settings.mode, difficulty: settings.difficulty, log });
    const ok = await copyText(reportToText(report));
    setToast(ok ? 'Rapport copié : colle-le dans une issue' : 'Copie impossible');
    setTimeout(() => setToast(null), 2500);
  };

  return (
    <>
      <div className="footer">
        {!match && <button className="btn" onClick={onRestart}>Nouvelle partie</button>}
        {match && result && <button className="btn primary" onClick={match.onContinue}>Continuer la campagne</button>}
        <button className="btn" onClick={copy}>Copier le rapport</button>
      </div>
      <p className="muted small center">Partie n° {settings.seed}</p>
      {toast && <div className="toast">{toast}</div>}
    </>
  );
}
