// Rapport de partie : tout ce qu'il faut pour reproduire un problème.
// Le joueur le copie et le colle dans une issue GitLab (ou à Claude).



export type Report = {
  app: string;
  version: string;
  game: string;
  seed: number;
  mode: string;
  difficulty: string;
  date: string;
  device: string;
  log: unknown[];
  note?: string;
};

export function appVersion(): string {
  return typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';
}

export function buildReport(params: Omit<Report, 'app' | 'version' | 'date' | 'device'>): Report {
  return {
    app: 'epreuves',
    version: appVersion(),
    date: new Date().toISOString(),
    device: typeof navigator !== 'undefined' ? navigator.userAgent : 'test',
    ...params,
  };
}

export function reportToText(r: Report): string {
  return ['```json', JSON.stringify(r, null, 1), '```'].join('\n');
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Repli pour les navigateurs qui refusent l'API presse-papiers
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}
