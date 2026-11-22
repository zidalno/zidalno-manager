// Catalogue de pièces et de couleurs.
// Une pièce = (type, couleur). Le type encode la forme : "2x4" = brique 2x4, "2x4p" = plaque 2x4.

export const COLORS = {
  red:       { name: 'Rouge',        hex: '#c91a09' },
  darkred:   { name: 'Rouge foncé',  hex: '#720e0f' },
  orange:    { name: 'Orange',       hex: '#fe8a18' },
  yellow:    { name: 'Jaune',        hex: '#f2cd37' },
  green:     { name: 'Vert',         hex: '#237841' },
  blue:      { name: 'Bleu',         hex: '#0055bf' },
  lightblue: { name: 'Bleu clair',   hex: '#9fc3e9' },
  white:     { name: 'Blanc',        hex: '#f2f3f2' },
  gray:      { name: 'Gris clair',   hex: '#9ba19d' },
  darkgray:  { name: 'Gris foncé',   hex: '#6d6e5c' },
  black:     { name: 'Noir',         hex: '#1b2a34' },
  brown:     { name: 'Marron',       hex: '#582a12' },
}

// Types de pièces : dimensions en tenons (w <= d) et hauteur en "plaques" (brique = 3, plaque = 1).
export const PART_TYPES = {
  '1x1':  { w: 1, d: 1, h: 3 },
  '1x2':  { w: 1, d: 2, h: 3 },
  '1x3':  { w: 1, d: 3, h: 3 },
  '1x4':  { w: 1, d: 4, h: 3 },
  '2x2':  { w: 2, d: 2, h: 3 },
  '2x3':  { w: 2, d: 3, h: 3 },
  '2x4':  { w: 2, d: 4, h: 3 },
  '2x6':  { w: 2, d: 6, h: 3 },
  '1x1p': { w: 1, d: 1, h: 1 },
  '1x2p': { w: 1, d: 2, h: 1 },
  '1x4p': { w: 1, d: 4, h: 1 },
  '2x2p': { w: 2, d: 2, h: 1 },
  '2x3p': { w: 2, d: 3, h: 1 },
  '2x4p': { w: 2, d: 4, h: 1 },
  '2x6p': { w: 2, d: 6, h: 1 },
  '4x4p': { w: 4, d: 4, h: 1 },
}

export const typeLabel = (t) => {
  const p = PART_TYPES[t]
  return `${p.h === 1 ? 'Plaque' : 'Brique'} ${p.w}×${p.d}`
}

// Type canonique d'une pièce posée (orientation ignorée).
export const typeOf = ({ w, d, h }) => `${Math.min(w, d)}x${Math.max(w, d)}${h === 1 ? 'p' : ''}`

export const partKey = (type, color) => `${type}|${color}`
export const splitKey = (key) => key.split('|')
