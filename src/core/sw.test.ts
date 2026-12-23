import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const BASE = 'https://exemple.test/Epreuves/';
const PAGE = `<link rel="manifest" href="./manifest.webmanifest" />
<script type="module" crossorigin src="./assets/index-abc.js"></script>
<link rel="stylesheet" crossorigin href="./assets/index-abc.css">`;

/** Charge static/sw.js avec un réseau et un cache simulés. */
function loadWorker() {
  const net = { online: true };
  const store = new Map<string, Response>();
  const url = (r: string | { url: string }) => new URL(typeof r === 'string' ? r : r.url, BASE).href;
  const fetch = async (r: string | { url: string }) => {
    if (!net.online) throw new TypeError('hors ligne');
    const u = url(r);
    return new Response(u === BASE || u.endsWith('.html') ? PAGE : `contenu de ${u}`);
  };
  const cache = {
    put: async (r: string | { url: string }, res: Response) => { store.set(url(r), res); },
    addAll: async (list: string[]) => { for (const r of list) store.set(url(r), await fetch(r)); },
  };
  const caches = { open: async () => cache, match: async (r: string | { url: string }) => store.get(url(r))?.clone() };
  const listeners: Record<string, (event: object) => void> = {};
  const self = {
    addEventListener: (type: string, fn: (event: object) => void) => { listeners[type] = fn; },
    skipWaiting: () => {},
    location: new URL(BASE),
  };
  runInContext(readFileSync('static/sw.js', 'utf8'), createContext({ self, caches, fetch, URL, Error }));

  return {
    net,
    install: async () => {
      let done: Promise<unknown> = Promise.resolve();
      listeners.install({ waitUntil: (p: Promise<unknown>) => { done = p; } });
      await done;
    },
    get: async (path: string, mode = 'no-cors') => {
      let answer: Promise<Response | undefined> | undefined;
      const request = { url: url(path), method: 'GET', mode, headers: new Headers() };
      listeners.fetch({ request, respondWith: (p: Promise<Response | undefined>) => { answer = p; } });
      return (await answer)?.text();
    },
  };
}

describe('Service worker', () => {
  it('après la seule installation, la page, le JS et le CSS sont servis hors ligne', async () => {
    const sw = loadWorker();
    await sw.install();
    sw.net.online = false;
    expect(await sw.get('./', 'navigate')).toBe(PAGE);
    expect(await sw.get('./assets/index-abc.js')).toContain('index-abc.js');
    expect(await sw.get('./assets/index-abc.css')).toContain('index-abc.css');
  });
});
