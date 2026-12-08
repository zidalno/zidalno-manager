import React, { useState, useEffect, useMemo } from 'react';
import { MapPin, PlusCircle, Trash2, ExternalLink, RefreshCw, Phone, Copy, Lightbulb, ChevronDown, ChevronUp, CheckCircle2, XCircle, AlertTriangle, Clock, HelpCircle } from 'lucide-react';

const STORAGE_KEY = 'zidalno_stock_log';

const PRODUCT_TYPES = ['ETB', 'UPC', 'Display', 'Bundle', 'Coffret', 'Tripack', 'Blister'];

// Recherche directe quand le format d'URL est fiable, sinon recherche Google limitée au site.
const googleSite = (domain) => (q) => `https://www.google.com/search?q=${encodeURIComponent(`site:${domain} ${q}`)}`;
const CHAINS = [
  { id: 'leclerc', name: 'Leclerc', search: googleSite('e.leclerc') },
  { id: 'auchan', name: 'Auchan', search: googleSite('auchan.fr') },
  { id: 'carrefour', name: 'Carrefour', search: (q) => `https://www.carrefour.fr/s?q=${encodeURIComponent(q)}` },
  { id: 'cultura', name: 'Cultura', search: googleSite('cultura.com') },
  { id: 'fnac', name: 'Fnac', search: (q) => `https://www.fnac.com/SearchResult/ResultList.aspx?Search=${encodeURIComponent(q)}` },
  { id: 'micromania', name: 'Micromania', search: googleSite('micromania.fr') },
  { id: 'smyths', name: 'Smyths Toys', search: googleSite('smythstoys.com') },
  { id: 'grande-recre', name: 'La Grande Récré', search: googleSite('lagranderecre.fr') },
  { id: 'joueclub', name: 'JouéClub', search: googleSite('joueclub.fr') },
  { id: 'intermarche', name: 'Intermarché', search: googleSite('intermarche.com') },
  { id: 'cora', name: 'Cora', search: googleSite('cora.fr') },
  { id: 'amazon', name: 'Amazon', search: (q) => `https://www.amazon.fr/s?k=${encodeURIComponent(q)}` },
  { id: 'pokemoncenter', name: 'Pokémon Center', search: googleSite('pokemoncenter.com') },
  { id: 'autre', name: 'Autre', search: googleSite('') },
];

const STATUSES = {
  instock: { label: 'En stock', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40', Icon: CheckCircle2 },
  low: { label: 'Peu de stock', color: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40', Icon: AlertTriangle },
  incoming: { label: 'Arrivage prévu', color: 'bg-blue-500/20 text-blue-300 border-blue-500/40', Icon: Clock },
  out: { label: 'Rupture', color: 'bg-red-500/20 text-red-300 border-red-500/40', Icon: XCircle },
  unknown: { label: 'Inconnu', color: 'bg-slate-600/30 text-slate-300 border-slate-500/40', Icon: HelpCircle },
};

const IDEAS = [
  { t: 'Click & Collect : le plus fiable', d: "Sur la fiche produit, choisis ton magasin : Cultura, Fnac, Smyths, Micromania, Auchan et Carrefour affichent le stock par magasin. Note le résultat dans le Radar." },
  { t: 'Un coup de fil au rayon jouets', d: "Les stocks en ligne des hypers sont souvent faux. Demande le rayon jouets/jeux vidéo, donne le code-barres ou le nom exact du produit. Le script ci-dessous est prêt à copier." },
  { t: 'Scanner le code-barres en rayon', d: "Les bornes de prix et les applis magasin (Leclerc, Carrefour, Auchan) donnent souvent le stock du magasin quand tu scannes l'EAN." },
  { t: 'Surveiller la page produit', d: "Colle l'URL d'une fiche : le bouton Vérifier lit la dispo en ligne. Le magasin précis reste à confirmer à la main (les sites bloquent souvent les robots)." },
  { t: 'Rythme de réassort', d: "Le Radar garde l'historique : tu verras quels magasins sont servis, quel jour, et tu pourras caler tes tournées sur le jour de livraison." },
  { t: 'Alertes et communautés', d: "Les groupes Discord/Telegram de restock FR partagent les arrivages en temps réel : un bon complément pour savoir où aller regarder en premier." },
];

const timeAgo = (iso) => {
  const diff = Date.now() - new Date(iso).getTime();
  const h = Math.floor(diff / 36e5);
  if (h < 1) return "à l'instant";
  if (h < 24) return `il y a ${h} h`;
  const d = Math.floor(h / 24);
  return `il y a ${d} j`;
};
const ageClass = (iso) => {
  const h = (Date.now() - new Date(iso).getTime()) / 36e5;
  if (h < 24) return 'text-emerald-400';
  if (h < 24 * 7) return 'text-slate-300';
  return 'text-slate-500';
};

const phoneScript = (product, store) =>
  `Bonjour, je cherche "${product || 'un ETB / UPC Pokémon'}"${store ? ` dans votre magasin ${store}` : ''}. ` +
  `Est-ce que vous en avez en stock actuellement, et combien ? Si non, savez-vous quand est le prochain arrivage ? ` +
  `Est-ce possible de me le mettre de côté ? Merci !`;

export default function StockRadar() {
  const [log, setLog] = useState([]);
  const [showIdeas, setShowIdeas] = useState(false);
  const [checking, setChecking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState({ type: 'ETB', product: '', chain: 'leclerc', store: '', status: 'instock', qty: '', price: '', url: '', note: '' });

  useEffect(() => {
    try { const s = localStorage.getItem(STORAGE_KEY); if (s) setLog(JSON.parse(s)); } catch { /* données corrompues */ }
  }, []);
  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(log)); }, [log]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const chainOf = (id) => CHAINS.find((c) => c.id === id) || CHAINS[CHAINS.length - 1];
  const fullName = `${form.type} ${form.product}`.trim();

  const addEntry = (e) => {
    e.preventDefault();
    if (!form.product.trim()) return;
    setLog((l) => [{ id: Date.now().toString(), ...form, product: form.product.trim(), store: form.store.trim(), qty: form.qty === '' ? null : Number(form.qty), price: form.price === '' ? null : Number(form.price), at: new Date().toISOString() }, ...l]);
    setForm((f) => ({ ...f, qty: '', price: '', note: '' }));
  };

  const checkUrl = async () => {
    if (!form.url) return;
    setChecking(true);
    try {
      const r = await fetch(`/api/stock?url=${encodeURIComponent(form.url)}`);
      const data = await r.json();
      if (data.error) { alert(data.error); return; }
      setForm((f) => ({ ...f, status: data.status, price: data.price != null ? String(data.price) : f.price, note: data.hint || f.note }));
    } catch {
      alert("Vérification indisponible (l'API tourne uniquement une fois déployée sur Vercel).");
    } finally { setChecking(false); }
  };

  // Dernier relevé par produit + magasin
  const latest = useMemo(() => {
    const map = new Map();
    [...log].sort((a, b) => new Date(b.at) - new Date(a.at)).forEach((e) => {
      const key = `${e.type}|${e.product.toLowerCase()}|${e.chain}|${e.store.toLowerCase()}`;
      if (!map.has(key)) map.set(key, e);
    });
    return [...map.values()];
  }, [log]);

  const byProduct = useMemo(() => {
    const groups = {};
    latest.forEach((e) => { (groups[`${e.type} ${e.product}`] ||= []).push(e); });
    return Object.entries(groups);
  }, [latest]);

  // Magasins à revisiter : relevé le plus ancien en premier
  const toCheck = useMemo(() => {
    const stores = new Map();
    log.forEach((e) => {
      const key = `${e.chain}|${e.store.toLowerCase()}`;
      const cur = stores.get(key);
      if (!cur || new Date(e.at) > new Date(cur.at)) stores.set(key, e);
    });
    return [...stores.values()].sort((a, b) => new Date(a.at) - new Date(b.at)).slice(0, 5);
  }, [log]);

  const copyScript = async () => {
    try { await navigator.clipboard.writeText(phoneScript(fullName, form.store && `${chainOf(form.chain).name} ${form.store}`)); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* presse-papiers indisponible */ }
  };

  const inputCls = 'w-full bg-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none border border-slate-700 focus:border-blue-500';

  return (
    <div className="space-y-4">
      {/* Brainstorm */}
      <div className="bg-slate-800/60 border border-white/10 rounded-xl">
        <button onClick={() => setShowIdeas(!showIdeas)} className="w-full flex items-center justify-between px-3 py-2 text-xs font-bold text-yellow-400">
          <span className="flex items-center gap-2"><Lightbulb size={14} /> Comment connaître le stock d'un magasin ?</span>
          {showIdeas ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
        {showIdeas && (
          <div className="px-3 pb-3 space-y-2">
            {IDEAS.map((i) => (
              <div key={i.t} className="text-[11px] leading-snug"><span className="font-bold text-white">{i.t}.</span> <span className="text-slate-400">{i.d}</span></div>
            ))}
          </div>
        )}
      </div>

      {/* Saisie d'un relevé */}
      <form onSubmit={addEntry} className="bg-slate-800 border border-white/10 rounded-xl p-3 space-y-2">
        <div className="text-[10px] font-bold text-slate-400 uppercase">Nouveau relevé</div>
        <div className="grid grid-cols-3 gap-2">
          <select value={form.type} onChange={set('type')} className={inputCls}>{PRODUCT_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
          <input className={`${inputCls} col-span-2`} placeholder="Extension (ex : Prismatiques)" value={form.product} onChange={set('product')} list="radar-products" />
          <datalist id="radar-products">{[...new Set(log.map((e) => e.product))].map((p) => <option key={p} value={p} />)}</datalist>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <select value={form.chain} onChange={set('chain')} className={inputCls}>{CHAINS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <input className={inputCls} placeholder="Ville (ex : Le Raincy)" value={form.store} onChange={set('store')} />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <select value={form.status} onChange={set('status')} className={inputCls}>{Object.entries(STATUSES).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}</select>
          <input type="number" min="0" className={inputCls} placeholder="Quantité vue" value={form.qty} onChange={set('qty')} />
          <input type="number" min="0" step="0.01" className={inputCls} placeholder="Prix €" value={form.price} onChange={set('price')} />
        </div>
        <div className="flex gap-2">
          <input className={inputCls} placeholder="URL de la fiche produit (optionnel)" value={form.url} onChange={set('url')} />
          <button type="button" onClick={checkUrl} disabled={!form.url || checking} className="shrink-0 bg-blue-600 disabled:opacity-40 hover:bg-blue-500 px-3 rounded-lg text-xs font-bold flex items-center gap-1">
            <RefreshCw size={12} className={checking ? 'animate-spin' : ''} /> Vérifier
          </button>
        </div>
        <input className={inputCls} placeholder="Note (ex : 3 sur palette, limite 2 par client)" value={form.note} onChange={set('note')} />
        <button className="w-full bg-emerald-600 hover:bg-emerald-500 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1"><PlusCircle size={14} /> Enregistrer le relevé</button>
      </form>

      {/* Liens rapides + script téléphone */}
      <div className="bg-slate-800 border border-white/10 rounded-xl p-3 space-y-2">
        <div className="text-[10px] font-bold text-slate-400 uppercase">Chercher « {fullName || 'produit'} » chez…</div>
        <div className="flex flex-wrap gap-1.5">
          {CHAINS.filter((c) => c.id !== 'autre').map((c) => (
            <a key={c.id} href={c.search(`pokemon ${fullName}`)} target="_blank" rel="noreferrer" className="px-2 py-1 rounded-full bg-slate-700 hover:bg-slate-600 text-[10px] font-bold flex items-center gap-1">{c.name}<ExternalLink size={9} /></a>
          ))}
        </div>
        <div className="flex gap-2 items-start pt-1">
          <p className="flex-1 text-[10px] text-slate-400 italic leading-snug"><Phone size={10} className="inline mr-1" />{phoneScript(fullName, form.store && `${chainOf(form.chain).name} ${form.store}`)}</p>
          <button onClick={copyScript} className="shrink-0 bg-slate-700 hover:bg-slate-600 px-2 py-1 rounded text-[10px] font-bold flex items-center gap-1"><Copy size={10} />{copied ? 'Copié' : 'Copier'}</button>
        </div>
      </div>

      {/* Tournée */}
      {toCheck.length > 0 && (
        <div className="bg-slate-800 border border-white/10 rounded-xl p-3">
          <div className="text-[10px] font-bold text-slate-400 uppercase mb-2">À revérifier en premier</div>
          <div className="space-y-1">
            {toCheck.map((e) => (
              <div key={e.id} className="flex justify-between text-xs"><span className="flex items-center gap-1"><MapPin size={11} className="text-slate-500" />{chainOf(e.chain).name} {e.store}</span><span className={ageClass(e.at)}>{timeAgo(e.at)}</span></div>
            ))}
          </div>
        </div>
      )}

      {/* Matrice produit × magasin */}
      {byProduct.length === 0 && <div className="text-center py-8 text-slate-500 text-xs">Aucun relevé. Ajoute ton premier magasin ci-dessus.</div>}
      {byProduct.map(([name, entries]) => (
        <div key={name} className="bg-slate-800 border border-white/10 rounded-xl overflow-hidden">
          <div className="px-3 py-2 bg-slate-700/50 text-xs font-black">{name}</div>
          <div className="divide-y divide-white/5">
            {entries.map((e) => {
              const s = STATUSES[e.status] || STATUSES.unknown;
              return (
                <div key={e.id} className="px-3 py-2 flex items-center gap-2 text-xs">
                  <div className="flex-1 min-w-0">
                    <div className="font-bold truncate">{chainOf(e.chain).name} {e.store}</div>
                    <div className="text-[10px] text-slate-500 truncate">{e.note}{e.url && <a href={e.url} target="_blank" rel="noreferrer" className="ml-1 text-blue-400">fiche</a>}</div>
                  </div>
                  {e.price != null && <span className="text-[10px] text-slate-300">{e.price.toFixed(2)} €</span>}
                  <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold flex items-center gap-1 ${s.color}`}><s.Icon size={10} />{s.label}{e.qty != null ? ` ×${e.qty}` : ''}</span>
                  <span className={`text-[10px] w-16 text-right ${ageClass(e.at)}`}>{timeAgo(e.at)}</span>
                  <button onClick={() => setLog((l) => l.filter((x) => x.id !== e.id))} className="text-slate-600 hover:text-red-500"><Trash2 size={12} /></button>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
