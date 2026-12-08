// api/stock.js
// Lit la disponibilité d'une fiche produit (données structurées schema.org / JSON-LD).
// Limite connue : ça donne la dispo EN LIGNE d'une page, pas le stock d'un rayon précis.
// Certains sites (anti-bot) renvoient 403 : le statut sera alors "unknown".

const ALLOWED_DOMAINS = [
  'amazon.fr', 'fnac.com', 'carrefour.fr', 'auchan.fr', 'e.leclerc', 'leclerc.com',
  'cultura.com', 'micromania.fr', 'smythstoys.com', 'pokemoncenter.com',
  'intermarche.com', 'joueclub.fr', 'lagranderecre.fr', 'maxitoys.fr',
  'king-jouet.com', 'cdiscount.com', 'cora.fr', 'magasins-u.com',
];

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

export const isAllowedUrl = (raw) => {
  let u;
  try { u = new URL(raw); } catch { return false; }
  if (u.protocol !== 'https:') return false;
  return ALLOWED_DOMAINS.some((d) => u.hostname === d || u.hostname.endsWith('.' + d));
};

const AVAILABILITY_MAP = {
  instock: 'instock',
  onlineonly: 'instock',
  instoreonly: 'instock',
  limitedavailability: 'low',
  outofstock: 'out',
  soldout: 'out',
  discontinued: 'out',
  preorder: 'incoming',
  presale: 'incoming',
  backorder: 'incoming',
};

const normalizeAvailability = (value) => {
  if (!value || typeof value !== 'string') return null;
  const key = value.split('/').pop().toLowerCase();
  return AVAILABILITY_MAP[key] || null;
};

// Parcourt récursivement les blocs JSON-LD à la recherche d'offres.
const collectOffers = (node, out) => {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) { node.forEach((n) => collectOffers(n, out)); return; }
  if (node.availability) {
    out.push({ status: normalizeAvailability(node.availability), price: node.price ?? node.lowPrice ?? null });
  }
  if (node.name && typeof node.name === 'string' && !out.title) out.title = node.name;
  Object.values(node).forEach((v) => { if (v && typeof v === 'object') collectOffers(v, out); });
};

export const parseAvailability = (html) => {
  const offers = [];
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    try { collectOffers(JSON.parse(m[1].trim()), offers); } catch { /* bloc invalide, on ignore */ }
  }
  const known = offers.filter((o) => o.status);
  if (known.length === 0) return { status: 'unknown', price: null, title: offers.title || null };
  // Si au moins une offre est en stock, le produit est dispo.
  const pick = known.find((o) => o.status === 'instock') || known.find((o) => o.status === 'low') || known[0];
  return { status: pick.status, price: pick.price != null ? Number(pick.price) : null, title: offers.title || null };
};

export default async function handler(req, res) {
  const { url } = req.query;
  if (!url) return res.status(400).json({ error: 'Paramètre url requis' });
  if (!isAllowedUrl(url)) return res.status(400).json({ error: 'Domaine non autorisé (enseignes TCG uniquement)' });

  try {
    let current = url;
    let response;
    for (let hop = 0; hop < 4; hop++) {
      response = await fetch(current, {
        redirect: 'manual',
        signal: AbortSignal.timeout(8000),
        headers: { 'User-Agent': UA, 'Accept-Language': 'fr-FR,fr;q=0.9' },
      });
      if (response.status >= 300 && response.status < 400 && response.headers.get('location')) {
        const next = new URL(response.headers.get('location'), current).toString();
        if (!isAllowedUrl(next)) return res.status(400).json({ error: 'Redirection vers un domaine non autorisé' });
        current = next;
        continue;
      }
      break;
    }

    if (!response.ok) {
      return res.status(200).json({ status: 'unknown', httpStatus: response.status, hint: 'Le site bloque les requêtes automatiques ou la page est introuvable.' });
    }

    const html = await response.text();
    const result = parseAvailability(html);
    res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate');
    return res.status(200).json({
      ...result,
      checkedAt: new Date().toISOString(),
      hint: result.status === 'unknown' ? 'Aucune donnée de dispo dans la page (chargée en JavaScript ou masquée).' : undefined,
    });
  } catch (error) {
    return res.status(500).json({ error: 'Vérification impossible', details: error.message });
  }
}
