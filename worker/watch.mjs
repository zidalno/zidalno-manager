// Worker de surveillance de stock — à lancer en continu sur un VPS (Node 18+).
// Lit worker/watchlist.json, vérifie chaque fiche produit, et envoie une alerte
// (Discord et/ou Telegram) quand le statut change vers "en stock" / "peu de stock".
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parseAvailability, isAllowedUrl } from '../api/stock.js';

const DIR = dirname(fileURLToPath(import.meta.url));
const WATCHLIST = process.env.WATCHLIST || join(DIR, 'watchlist.json');
const STATE = process.env.STATE_FILE || join(DIR, 'state.json');
const INTERVAL_MIN = Number(process.env.INTERVAL_MIN || 10);
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

export const shouldAlert = (prev, next) =>
  (next === 'instock' || next === 'low') && prev !== 'instock' && prev !== 'low';

const notify = async (text) => {
  const { DISCORD_WEBHOOK_URL, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID } = process.env;
  const jobs = [];
  if (DISCORD_WEBHOOK_URL) jobs.push(fetch(DISCORD_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: text }) }));
  if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) jobs.push(fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text }) }));
  if (jobs.length === 0) console.log('[alerte, aucun canal configuré]', text);
  await Promise.allSettled(jobs);
};

const readJson = async (p, fallback) => { try { return JSON.parse(await readFile(p, 'utf8')); } catch { return fallback; } };

const check = async (item) => {
  const res = await fetch(item.url, { headers: { 'User-Agent': UA, 'Accept-Language': 'fr-FR,fr;q=0.9' }, signal: AbortSignal.timeout(15000) });
  if (!res.ok) return { status: 'unknown', http: res.status };
  return parseAvailability(await res.text());
};

export const runOnce = async () => {
  const items = await readJson(WATCHLIST, []);
  const state = await readJson(STATE, {});
  for (const item of items) {
    if (!isAllowedUrl(item.url)) { console.warn('URL ignorée (domaine non autorisé):', item.url); continue; }
    try {
      const r = await check(item);
      const prev = state[item.url]?.status;
      console.log(new Date().toISOString(), item.name, '→', r.status, r.http ? `(HTTP ${r.http})` : '');
      // On ne mémorise pas "unknown" : un blocage anti-bot ne doit pas déclencher de fausse alerte au retour.
      if (r.status !== 'unknown') {
        if (shouldAlert(prev, r.status)) await notify(`🟢 ${item.name} : ${r.status === 'low' ? 'peu de stock' : 'EN STOCK'}${r.price ? ` à ${r.price} €` : ''}\n${item.url}`);
        state[item.url] = { status: r.status, at: new Date().toISOString() };
      }
    } catch (e) {
      console.warn('Erreur', item.name, e.message);
    }
    await new Promise((ok) => setTimeout(ok, 2000 + Math.random() * 3000));
  }
  await writeFile(STATE, JSON.stringify(state, null, 2));
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const loop = async () => {
    await runOnce().catch((e) => console.error(e));
    setTimeout(loop, INTERVAL_MIN * 60000 * (0.8 + Math.random() * 0.4));
  };
  loop();
}
