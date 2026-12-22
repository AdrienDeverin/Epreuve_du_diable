import { useState } from 'react';
import { buildReport, copyText, reportToText } from '../core/report';
import type { GameSettings } from '../core/types';

type Props = {
  game: string;
  settings: GameSettings;
  log: unknown[];
  onRestart: () => void;
};

/** Bas d'écran commun : rejouer, et copier un rapport à coller dans une issue GitLab. */
export function GameFooter({ game, settings, log, onRestart }: Props) {
  const [toast, setToast] = useState<string | null>(null);

  const copy = async () => {
    const report = buildReport({ game, seed: settings.seed, mode: settings.mode, difficulty: settings.difficulty, log });
    const ok = await copyText(reportToText(report));
    setToast(ok ? 'Rapport copié : colle-le dans une issue' : 'Copie impossible');
    setTimeout(() => setToast(null), 2500);
  };

  return (
    <>
      <div className="footer">
        <button className="btn" onClick={onRestart}>Nouvelle partie</button>
        <button className="btn" onClick={copy}>Copier le rapport</button>
      </div>
      <p className="muted small center">Partie n° {settings.seed}</p>
      {toast && <div className="toast">{toast}</div>}
    </>
  );
}
