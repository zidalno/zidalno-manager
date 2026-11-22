// Import d'un set LEGO réel via l'API Rebrickable (clé gratuite : rebrickable.com/api).
// Seules les formes présentes dans notre catalogue sont importées ; le reste est compté comme "ignoré".
import { COLORS } from './parts.js'

// numéro de moule LEGO (design id) -> type de pièce du catalogue
export const PART_MAP = {
  3005: '1x1', 3004: '1x2', 3622: '1x3', 3010: '1x4', 3003: '2x2', 3002: '2x3', 3001: '2x4', 2456: '2x6',
  3024: '1x1p', 3023: '1x2p', 3710: '1x4p', 3022: '2x2p', 3021: '2x3p', 3020: '2x4p', 3795: '2x6p', 3031: '4x4p',
}

const hexToRgb = (h) => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
export function nearestColor(rgbHex) {
  const [r, g, b] = hexToRgb(rgbHex)
  let best = null, bd = Infinity
  for (const [id, { hex }] of Object.entries(COLORS)) {
    const [r2, g2, b2] = hexToRgb(hex)
    const d = (r - r2) ** 2 + (g - g2) ** 2 + (b - b2) ** 2
    if (d < bd) { bd = d; best = id }
  }
  return best
}

export async function fetchSet(setNum, apiKey) {
  const num = /-\d+$/.test(setNum) ? setNum : `${setNum}-1`
  const out = new Map(); let ignored = 0
  let url = `https://rebrickable.com/api/v3/lego/sets/${num}/parts/?page_size=1000`
  while (url) {
    const res = await fetch(url, { headers: { Authorization: `key ${apiKey}` } })
    if (res.status === 404) throw new Error(`Set ${num} introuvable.`)
    if (res.status === 401 || res.status === 403) throw new Error('Clé API refusée.')
    if (!res.ok) throw new Error(`Erreur Rebrickable (${res.status}).`)
    const json = await res.json()
    for (const r of json.results) {
      if (r.is_spare) continue
      const type = PART_MAP[r.part.part_num.replace(/\D.*$/, '')]
      if (!type) { ignored += r.quantity; continue }
      const color = nearestColor(`#${r.color.rgb}`)
      const k = `${type}|${color}`
      out.set(k, (out.get(k) || 0) + r.quantity)
    }
    url = json.next
  }
  return {
    parts: [...out].map(([k, qty]) => { const [type, color] = k.split('|'); return { type, color, qty } }),
    ignored,
  }
}
