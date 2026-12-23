// Sauvegarde de la campagne sur l'appareil (localStorage).
import { DAYS, type Campaign } from './rules';

const KEY = 'epreuves:campagne';
const PHASES = ['epreuve', 'prison', 'nuit', 'fin'];

/** Lit une sauvegarde ; null si elle est absente, abîmée ou cite un jeu qui n'existe plus. */
export function parseCampaign(text: string | null, gameIds: string[]): Campaign | null {
  if (!text) return null;
  try {
    const c = JSON.parse(text) as Campaign;
    const ok =
      c.version === 1 &&
      Number.isInteger(c.day) && c.day >= 1 && c.day <= DAYS &&
      PHASES.includes(c.phase) &&
      c.candidates.length >= 2 && c.candidates[0].human &&
      c.candidates.every((p) => typeof p.name === 'string' && Number.isFinite(p.coins)) &&
      c.schedule.length === DAYS && c.prisons.length === DAYS - 1 &&
      [...c.schedule, ...c.prisons].every((id) => gameIds.includes(id)) &&
      Array.isArray(c.days) &&
      [c.seed, c.started, c.recorded, c.puzzleDay].every(Number.isInteger) &&
      (c.phase === 'epreuve' || c.days.some((d) => d.day === c.day)) &&
      (c.phase !== 'prison' || !!c.days.find((d) => d.day === c.day)?.duel?.includes(0));
    return ok ? c : null;
  } catch {
    return null;
  }
}

export function loadCampaign(gameIds: string[]): Campaign | null {
  try { return parseCampaign(localStorage.getItem(KEY), gameIds); } catch { return null; }
}

/** Faux si le navigateur refuse d'enregistrer (navigation privée, stockage plein…). */
export function saveCampaign(c: Campaign): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(c)); return true; } catch { return false; }
}
