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

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Envoie un POST JSON et journalise un échec sans jamais afficher le token (il est dans l'URL Telegram).
const post = async (label, url, body) => {
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000) });
    if (!res.ok) {
      const detail = await res.json().then((j) => j.description || j.message || '').catch(() => '');
      console.error(`[${label}] échec HTTP ${res.status} ${detail}`);
      return false;
    }
    return true;
  } catch (e) {
    console.error(`[${label}] erreur réseau: ${e.name}`);
    return false;
  }
};

// alert = { title, price, url } ; text = repli en texte brut pour Discord / logs.
export const notify = async ({ title, price, url, text }) => {
  const { DISCORD_WEBHOOK_URL, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID } = process.env;
  const plain = text || `${title}${price ? ` — ${price} €` : ''}\n${url}`;
  const jobs = [];
  if (DISCORD_WEBHOOK_URL) {
    const body = text ? { content: text } : { embeds: [{ title, url, color: 0x2ecc71, fields: price ? [{ name: 'Prix', value: `${price} €`, inline: true }] : [], timestamp: new Date().toISOString() }] };
    jobs.push(post('discord', DISCORD_WEBHOOK_URL, body));
  }
  if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
    const html = text ? esc(text) : `<b>${esc(title)}</b>${price ? `\nPrix : ${esc(price)} €` : ''}\n<a href="${esc(url)}">Ouvrir la fiche</a>`;
    jobs.push(post('telegram', `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, { chat_id: TELEGRAM_CHAT_ID, text: html, parse_mode: 'HTML' }));
  }
  if (jobs.length === 0) console.log('[alerte, aucun canal configuré]', plain);
  return Promise.all(jobs);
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
        if (shouldAlert(prev, r.status)) await notify({ title: `🟢 ${item.name} : ${r.status === 'low' ? 'peu de stock' : 'EN STOCK'}`, price: r.price, url: item.url });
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
  if (process.argv.includes('--test')) {
    const out = await notify({ text: '✅ Test Zidalno : les alertes de restock fonctionnent.' });
    process.exit(out.length && out.every(Boolean) ? 0 : 1);
  }
  const loop = async () => {
    await runOnce().catch((e) => console.error(e));
    setTimeout(loop, INTERVAL_MIN * 60000 * (0.8 + Math.random() * 0.4));
  };
  loop();
}
