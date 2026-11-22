// Point d'entrée du "scan d'un tas de briques" (la partie qui rend Brickit magique).
//
// Brickit fait : photo -> détection d'objets (une boîte par brique) -> classification forme + couleur
// -> inventaire. Il faut donc un modèle entraîné ; il n'est PAS fourni ici.
//
// Contrat à respecter pour brancher un modèle (ONNX Runtime Web, TensorFlow.js, API distante...) :
//   detectBricks(image: ImageBitmap | HTMLImageElement) => Promise<Array<{ type: string, color: string, score: number }>>
// avec `type` ∈ clés de PART_TYPES et `color` ∈ clés de COLORS. Le reste de l'app (inventaire, idées,
// pas-à-pas) fonctionne déjà tel quel dès que cette fonction renvoie quelque chose.
export const detectorAvailable = false

export async function detectBricks() {
  throw new Error('Aucun modèle de détection branché (voir src/brick/detector.js).')
}

// Regroupe des détections en inventaire [{type,color,qty}]
export function detectionsToInventory(dets, minScore = 0.5) {
  const m = new Map()
  for (const d of dets) if (d.score >= minScore) m.set(`${d.type}|${d.color}`, (m.get(`${d.type}|${d.color}`) || 0) + 1)
  return [...m].map(([k, qty]) => { const [type, color] = k.split('|'); return { type, color, qty } })
}
