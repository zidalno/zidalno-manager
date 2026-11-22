// Moteur de correspondance : "avec ce que j'ai, qu'est-ce que je peux construire ?"
import { typeOf, partKey, splitKey } from './parts.js'

// Besoins d'un modèle (ou d'une tranche de pièces) -> Map clé -> quantité
export function partsOf(bricks) {
  const m = new Map()
  for (const b of bricks) {
    const k = partKey(typeOf(b), b.c)
    m.set(k, (m.get(k) || 0) + 1)
  }
  return m
}

// Inventaire [{type,color,qty}] -> Map clé -> quantité
export function inventoryMap(inv) {
  const m = new Map()
  for (const { type, color, qty } of inv) {
    if (qty > 0) m.set(partKey(type, color), (m.get(partKey(type, color)) || 0) + qty)
  }
  return m
}

const byType = (m) => {
  const out = new Map()
  for (const [k, q] of m) {
    const [type] = splitKey(k)
    out.set(type, (out.get(type) || 0) + q)
  }
  return out
}

/**
 * Compare un modèle à l'inventaire.
 * ignoreColor = true : seule la forme compte (on pourra recolorer à sa guise).
 */
export function matchBuild(inv, build, { ignoreColor = false } = {}) {
  let need = partsOf(build.bricks)
  let have = inv
  if (ignoreColor) { need = byType(need); have = byType(inv) }

  let total = 0, covered = 0
  const missing = []
  for (const [k, n] of need) {
    const h = have.get(k) || 0
    total += n
    covered += Math.min(n, h)
    if (h < n) missing.push({ key: k, need: n, have: h, lack: n - h })
  }
  return {
    total, covered, missing,
    ratio: total ? covered / total : 0,
    ok: missing.length === 0,
    lacking: total - covered,
  }
}

// Classement : constructibles d'abord, puis par pourcentage de pièces disponibles.
export function rankBuilds(inv, builds, opts) {
  return builds
    .map((b) => ({ build: b, match: matchBuild(inv, b, opts) }))
    .sort((a, b) => (b.match.ok - a.match.ok) || (b.match.ratio - a.match.ratio) || (a.build.bricks.length - b.build.bricks.length))
}
