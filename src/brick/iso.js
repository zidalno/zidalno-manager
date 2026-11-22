// Rendu isométrique sur canvas, sans dépendance.
import { COLORS } from './parts.js'

const COS = Math.cos(Math.PI / 6)
const ZK = 0.4 // une plaque (3,2 mm) vaut 0,4 tenon (8 mm)

// Rotation du modèle par pas de 90° autour de son centre
export function rotate(bricks, r) {
  let W = Math.max(...bricks.map((b) => b.x + b.w))
  let D = Math.max(...bricks.map((b) => b.y + b.d))
  let out = bricks
  for (let i = 0; i < (r & 3); i++) {
    out = out.map((b) => ({ ...b, x: D - (b.y + b.d), y: b.x, w: b.d, d: b.w }))
    ;[W, D] = [D, W]
  }
  return out
}

const proj = (x, y, z, s) => [(x - y) * COS * s, (x + y) * 0.5 * s - z * ZK * s]

function bbox(b, s) {
  const xs = [], ys = []
  for (const x of [b.x, b.x + b.w]) for (const y of [b.y, b.y + b.d]) for (const z of [b.z, b.z + b.h]) {
    const [px, py] = proj(x, y, z, s); xs.push(px); ys.push(py)
  }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
}

// Ordre de dessin (arrière -> avant) : tri topologique sur les boîtes qui se recouvrent à l'écran.
function drawOrder(bricks) {
  const n = bricks.length
  const bb = bricks.map((b) => bbox(b, 1))
  const before = (a, b) => a.x + a.w <= b.x || a.y + a.d <= b.y || a.z + a.h <= b.z // a est derrière b
  const deps = bricks.map(() => [])
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if (i === j) continue
    const [a, b] = [bb[i], bb[j]]
    const screenOverlap = a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]
    if (screenOverlap && before(bricks[i], bricks[j])) deps[j].push(i)
  }
  const seen = new Array(n).fill(false), order = []
  const visit = (i) => { if (seen[i]) return; seen[i] = true; deps[i].forEach(visit); order.push(i) }
  for (let i = 0; i < n; i++) visit(i)
  return order
}

const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16)
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * f))))
  return `rgb(${c[0]},${c[1]},${c[2]})`
}

function poly(ctx, pts, fill, stroke) {
  ctx.beginPath()
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.closePath()
  ctx.fillStyle = fill; ctx.fill()
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke() }
}

function stud(ctx, cx, cy, cz, s, hex) {
  const r = 0.3, rx = r * s * COS * Math.SQRT2, ry = r * s * Math.SQRT1_2
  const [px, py] = proj(cx, cy, cz, s)
  const hgt = 0.2 * s
  ctx.fillStyle = shade(hex, 0.8)
  ctx.beginPath(); ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2); ctx.fill()
  ctx.fillRect(px - rx, py - hgt, rx * 2, hgt)
  ctx.beginPath(); ctx.ellipse(px, py - hgt, rx, ry, 0, 0, Math.PI * 2)
  ctx.fillStyle = shade(hex, 1.1); ctx.fill()
}

/**
 * Dessine les `count` premières pièces de `full` (le modèle complet) dans un canvas.
 * `hlFrom`..`hlTo` : indices des pièces à mettre en évidence (étape courante).
 */
export function drawModel(canvas, full, { count = full.length, rot = 0, hlFrom = 0, hlTo = 0, pad = 14 } = {}) {
  const dpr = window.devicePixelRatio || 1
  const W = canvas.clientWidth, H = canvas.clientHeight
  if (!W || !H) return
  canvas.width = W * dpr; canvas.height = H * dpr
  const ctx = canvas.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, W, H)
  if (!full.length) return

  const all = rotate(full, rot)
  // cadrage calculé sur le modèle complet pour que la vue ne saute pas d'une étape à l'autre
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const b of all) { const [a, c, d, e] = bbox(b, 1); minX = Math.min(minX, a); minY = Math.min(minY, c); maxX = Math.max(maxX, d); maxY = Math.max(maxY, e) }
  const extra = 0.25 // les tenons dépassent du dernier niveau
  const s = Math.min((W - pad * 2) / (maxX - minX), (H - pad * 2) / (maxY - minY + extra))
  ctx.translate((W - (maxX + minX) * s) / 2, (H - (maxY + minY) * s) / 2 - extra * s * 0.5)

  const list = all.slice(0, count)
  for (const i of drawOrder(list)) {
    const b = list[i], hex = COLORS[b.c].hex, hl = i >= hlFrom && i < hlTo
    const x0 = b.x, x1 = b.x + b.w, y0 = b.y, y1 = b.y + b.d, z0 = b.z, z1 = b.z + b.h
    const P = (x, y, z) => proj(x, y, z, s)
    const edge = hl ? '#ffffff' : 'rgba(0,0,0,.35)'
    poly(ctx, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], shade(hex, 0.78), edge)
    poly(ctx, [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)], shade(hex, 0.6), edge)
    poly(ctx, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], shade(hex, 1), edge)
    for (let a = 0; a < b.w; a++) for (let c = 0; c < b.d; c++) stud(ctx, b.x + a + 0.5, b.y + c + 0.5, z1, s, hex)
    if (hl) {
      // contour lumineux autour de la pièce à poser
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 2; ctx.shadowColor = '#fff'; ctx.shadowBlur = 10
      ctx.beginPath()
      ;[P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), P(x0, y1, z1)].forEach(([a, c], k) => (k ? ctx.lineTo(a, c) : ctx.moveTo(a, c)))
      ctx.closePath(); ctx.stroke(); ctx.restore()
    }
  }
}
