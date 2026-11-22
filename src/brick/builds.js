// Modèles constructibles. Chaque modèle est une liste ORDONNÉE de pièces posées :
//   x, y = position (en tenons), z = hauteur (en plaques), w × d = emprise, h = hauteur (3 = brique, 1 = plaque), c = couleur.
// La liste de pièces nécessaires et les étapes sont déduites automatiquement : on ne les écrit jamais à la main.

import { typeOf } from './parts.js'

const B = (x, y, z, w, d, c, h = 3) => ({ x, y, z, w, d, h, c })

const maison = () => [
  B(0, 0, 0, 4, 4, 'gray', 1), B(4, 0, 0, 2, 4, 'gray', 1),
  // murs, couche 1 (porte = trou en x 2-3 sur la façade)
  B(0, 0, 1, 2, 1, 'white'), B(4, 0, 1, 2, 1, 'white'),
  B(0, 3, 1, 4, 1, 'white'), B(4, 3, 1, 2, 1, 'white'),
  B(0, 1, 1, 1, 2, 'white'), B(5, 1, 1, 1, 2, 'white'),
  // couche 2, décalée pour que les briques s'imbriquent
  B(0, 0, 4, 2, 1, 'white'), B(4, 0, 4, 2, 1, 'white'),
  B(0, 3, 4, 2, 1, 'white'), B(2, 3, 4, 4, 1, 'white'),
  B(0, 1, 4, 1, 2, 'white'), B(5, 1, 4, 1, 2, 'white'),
  // linteau + haut des murs
  B(0, 0, 7, 4, 1, 'red'), B(4, 0, 7, 2, 1, 'red'),
  B(0, 3, 7, 2, 1, 'red'), B(2, 3, 7, 4, 1, 'red'),
  B(0, 1, 7, 1, 2, 'red'), B(5, 1, 7, 1, 2, 'red'),
  // toit
  B(0, 0, 10, 6, 2, 'darkred'), B(0, 2, 10, 6, 2, 'darkred'),
  B(1, 0, 13, 4, 2, 'darkred'), B(1, 2, 13, 4, 2, 'darkred'),
  B(2, 1, 16, 2, 2, 'darkred'),
]

const voiture = () => [
  B(0, 0, 0, 2, 1, 'black'), B(4, 0, 0, 2, 1, 'black'),
  B(0, 3, 0, 2, 1, 'black'), B(4, 3, 0, 2, 1, 'black'),
  B(0, 0, 3, 6, 2, 'red', 1), B(0, 2, 3, 6, 2, 'red', 1),
  B(0, 0, 4, 6, 2, 'red'), B(0, 2, 4, 6, 2, 'red'),
  B(1, 0, 7, 4, 2, 'lightblue'), B(1, 2, 7, 4, 2, 'lightblue'),
  B(1, 0, 10, 4, 2, 'red', 1), B(1, 2, 10, 4, 2, 'red', 1),
  B(5, 0, 7, 1, 1, 'yellow', 1), B(5, 3, 7, 1, 1, 'yellow', 1),
  B(0, 0, 7, 1, 1, 'orange', 1), B(0, 3, 7, 1, 1, 'orange', 1),
]

const tour = () => {
  const out = [B(0, 0, 0, 4, 4, 'darkgray', 1)]
  for (let k = 0; k < 5; k++) {
    const z = 1 + 3 * k
    const c = k % 2 ? 'white' : 'gray'
    if (k % 2 === 0) out.push(B(0, 0, z, 4, 2, c), B(0, 2, z, 4, 2, c))
    else out.push(B(0, 0, z, 2, 4, c), B(2, 0, z, 2, 4, c))
  }
  out.push(B(1, 1, 16, 2, 2, 'red', 1))
  for (const [x, y] of [[0, 0], [2, 0], [0, 2], [3, 1], [1, 3], [3, 3]]) out.push(B(x, y, 16, 1, 1, 'gray'))
  return out
}

const robot = () => [
  B(0, 0, 0, 2, 2, 'darkgray'), B(4, 0, 0, 2, 2, 'darkgray'),
  B(0, 0, 3, 2, 2, 'gray'), B(4, 0, 3, 2, 2, 'gray'),
  B(0, 0, 6, 6, 2, 'black', 1),
  B(1, 0, 7, 4, 2, 'blue'), B(0, 0, 7, 1, 2, 'yellow'), B(5, 0, 7, 1, 2, 'yellow'),
  B(1, 0, 10, 4, 2, 'blue'), B(0, 0, 10, 1, 2, 'yellow'), B(5, 0, 10, 1, 2, 'yellow'),
  B(0, 0, 13, 6, 2, 'black', 1),
  B(2, 0, 14, 2, 2, 'gray'),
  B(2, 0, 17, 1, 1, 'red'), B(3, 1, 17, 1, 1, 'yellow', 1),
]

const arbre = () => [
  B(0, 0, 0, 4, 4, 'green', 1),
  B(1, 1, 1, 2, 2, 'brown'), B(1, 1, 4, 2, 2, 'brown'),
  B(0, 0, 7, 4, 2, 'green'), B(0, 2, 7, 4, 2, 'green'),
  B(0, 1, 10, 4, 2, 'green'),
  B(1, 1, 13, 2, 2, 'green'),
  B(0, 0, 10, 1, 1, 'red', 1), B(3, 0, 10, 1, 1, 'red', 1), B(3, 3, 10, 1, 1, 'red', 1),
]

export const BUILDS = [
  { id: 'maison',   name: 'Petite maison',   level: 'Facile',        desc: 'Une maison avec sa porte et son toit en pente.', bricks: maison() },
  { id: 'voiture',  name: 'Voiture rouge',   level: 'Facile',        desc: 'Une petite voiture avec phares et feux arrière.', bricks: voiture() },
  { id: 'arbre',    name: 'Pommier',         level: 'Très facile',   desc: 'Un tronc, un feuillage et quelques pommes.',      bricks: arbre() },
  { id: 'tour',     name: 'Tour de guet',    level: 'Moyen',         desc: 'Une tour crénelée qui alterne deux couleurs.',    bricks: tour() },
  { id: 'robot',    name: 'Robot',           level: 'Moyen',         desc: 'Un robot articulé… enfin presque.',               bricks: robot() },
]

// Découpe en étapes : on change d'étape à chaque nouvelle couche, ou après 4 pièces.
export function stepsOf(build) {
  const steps = []
  let from = 0
  build.bricks.forEach((b, i) => {
    if (i === from) return
    const prev = build.bricks[i - 1]
    if (b.z !== prev.z || i - from >= 4) {
      steps.push({ from, to: i })
      from = i
    }
  })
  steps.push({ from, to: build.bricks.length })
  return steps
}

export { typeOf }
