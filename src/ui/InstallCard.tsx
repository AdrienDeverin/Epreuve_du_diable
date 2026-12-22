import { useEffect, useState } from 'react';

// Événement Chrome/Edge qui permet d'afficher la fenêtre d'installation depuis l'appli.
type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

let deferred: InstallPrompt | null = null;
const listeners = new Set<() => void>();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as InstallPrompt;
    listeners.forEach((l) => l());
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    listeners.forEach((l) => l());
  });
}

const isStandalone = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true);

/** Carte d'installation sur l'accueil : bouton si le navigateur le permet, sinon la marche à suivre. */
export function InstallCard() {
  const [, refresh] = useState(0);
  const [showHelp, setShowHelp] = useState(false);
  useEffect(() => {
    const l = () => refresh((n) => n + 1);
    listeners.add(l);
    return () => { listeners.delete(l); };
  }, []);

  if (isStandalone()) return null; // déjà installée et ouverte comme une appli

  const install = async () => {
    if (!deferred) return setShowHelp(true);
    await deferred.prompt();
    await deferred.userChoice;
    deferred = null;
    refresh((n) => n + 1);
  };

  return (
    <div className="card">
      <div className="row spread">
        <b>Installer l'appli</b>
        <button className="btn primary" onClick={install}>Installer</button>
      </div>
      <p className="muted small" style={{ margin: '6px 0 0' }}>Icône sur l'écran d'accueil, plein écran, et jeu hors ligne.</p>
      {showHelp && (
        <ul className="rules">
          <li>Ouvre cette page dans <b>Chrome</b> (pas dans l'aperçu d'une autre appli, ni en navigation privée).</li>
          <li>Menu <b>⋮</b> en haut à droite, puis <b>Installer l'application</b> ou <b>Ajouter à l'écran d'accueil</b> &gt; <b>Installer</b>.</li>
          <li>Samsung Internet : menu <b>≡</b> &gt; <b>Ajouter la page à</b> &gt; <b>Écran d'accueil</b>.</li>
        </ul>
      )}
    </div>
  );
}
