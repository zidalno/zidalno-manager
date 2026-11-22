# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

---

## 🧱 BrickBuddy (prototype type Brickit)

Page séparée de l'app principale : `npm run dev` puis ouvrir `/brick.html`.

**Principe** : inventaire de pièces → modèles constructibles → pas-à-pas 3D.

| Fichier | Rôle |
|---|---|
| `src/brick/parts.js` | catalogue formes + couleurs |
| `src/brick/builds.js` | modèles = listes ordonnées de pièces posées (x, y, z, w, d, h, couleur). Liste de pièces et étapes sont **déduites** |
| `src/brick/engine.js` | correspondance inventaire ↔ modèle (option « ignorer les couleurs ») |
| `src/brick/iso.js` | rendu isométrique canvas (tri de profondeur, tenons, rotation) |
| `src/brick/rebrickable.js` | import d'un set réel via l'API Rebrickable (clé gratuite) |
| `src/brick/detector.js` | **point d'entrée du scan photo** : contrat à brancher avec un modèle de détection |

`node scripts/validate-builds.mjs` vérifie que chaque modèle est constructible dans l'ordre (pas de chevauchement, chaque pièce repose sur une autre).

Ajouter un modèle = ajouter une fonction dans `builds.js` et l'enregistrer dans `BUILDS`.
