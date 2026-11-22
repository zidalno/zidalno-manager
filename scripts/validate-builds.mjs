// Vérifie que chaque modèle est physiquement constructible dans l'ordre donné :
// pas de chevauchement, et chaque pièce repose sur le sol ou sur une pièce déjà posée.
import { BUILDS, stepsOf } from '../src/brick/builds.js'
import { partsOf } from '../src/brick/engine.js'

const overlap1d = (a0, a1, b0, b1) => a0 < b1 && b0 < a1
let bad = 0
for (const { id, bricks } of BUILDS) {
  const errs = []
  bricks.forEach((b, i) => {
    for (let j = 0; j < i; j++) {
      const o = bricks[j]
      if (overlap1d(b.x, b.x + b.w, o.x, o.x + o.w) && overlap1d(b.y, b.y + b.d, o.y, o.y + o.d) && overlap1d(b.z, b.z + b.h, o.z, o.z + o.h))
        errs.push(`pièce ${i} chevauche ${j}`)
    }
    if (b.z > 0) {
      const ok = bricks.slice(0, i).some((o) => o.z + o.h === b.z && overlap1d(b.x, b.x + b.w, o.x, o.x + o.w) && overlap1d(b.y, b.y + b.d, o.y, o.y + o.d))
      if (!ok) errs.push(`pièce ${i} ne repose sur rien`)
    }
  })
  const parts = partsOf(bricks)
  console.log(`${errs.length ? '✗' : '✓'} ${id}: ${bricks.length} pièces, ${stepsOf({ bricks }).length} étapes, ${parts.size} références`, errs.join('; '))
  bad += errs.length
}
process.exit(bad ? 1 : 0)
