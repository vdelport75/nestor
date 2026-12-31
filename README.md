# Nestor : menus & courses

Assistant de planification de repas pour la famille (2 parts par dÃ©faut) :
gÃ©nÃ©ration d'un menu hebdomadaire (5 dÃ®ners + 2 dÃ©jeuners), liste de courses
agrÃ©gÃ©e par magasin avec stocks dÃ©duits, export texte pour Google Keep, et
historique local des menus passÃ©s avec rotation anti-rÃ©pÃ©tition.

## Contenu

- `vibe/nestor-menu-courses/CANVAS.md` â application React mono-fichier (canvas Vibe).
- `app.html` â build autonome dÃ©ployable tel quel (voir DÃ©ploiement).
- `tools/build-app-html.js` â rÃ©gÃ©nÃ¨re `app.html` depuis le canvas.
- `tests/` â tests Node sans dÃ©pendance (`npm test`).

## RÃ¨gles mÃ©tier codifiÃ©es

- 5 dÃ®ners + 2 dÃ©jeuners, 2 parts, ajustables.
- Magasins : CARREFOUR, PICARD (purÃ©e prÃªte), MARCHÃ (fruits/frais).
- Export Keep : texte brut, sections en MAJUSCULES, une ligne par article,
  stocks soustraits, aucun prix ni quantitÃ© inventÃ©.
- Contraintes : pas d'ail/oignon/Ã©chalote/poireau, pas de lait de vache
  (laits vÃ©gÃ©taux OK, chÃ¨vre/feta tolÃ©rÃ©s), gluten surveillÃ©, fÃ©culents variÃ©s,
  â¤ 30 min sauf exception explicite, pas d'omelette, max 1 repas PST/semaine.
- Historique 100 % local (localStorage `nestor.history.v1`) : aucune donnÃ©e
  envoyÃ©e ailleurs, aucune Ã©criture auto dans Drive/Sheets/Keep.

## Source de recettes

18 recettes : 12 Jow + 6 [TheMealDB](https://www.themealdb.com) (base ouverte,
photos rÃ©elles, licence CC BY, attribution affichÃ©e dans l'app). L'API publique
utilise la clÃ© de test `1` (dÃ©veloppement uniquement) ; une clÃ© supporter est
requise pour une diffusion publique de l'API.

## DÃ©ploiement

1. **Canvas Vibe** (recommandÃ©) : ouvrir le canvas Â« Nestor : menus & courses Â»
   et partager le lien.
2. **GitHub Pages** : Settings â Pages â branche `main`, racine `/`, puis
   ouvrir `https://vdelport75.github.io/nestor/app.html`. Chaque push sur
   `main` redÃ©ploie automatiquement (~1 min).
3. **Fichier local / hÃ©bergement statique** : ouvrir `app.html` dans un
   navigateur, ou dÃ©poser le fichier sur Netlify Drop, Vercel, etc.
   Les CDN (React, Tailwind, Framer Motion) sont chargÃ©s par le navigateur ;
   les donnÃ©es restent en localStorage.

## DÃ©veloppement

```bash
npm test                          # lance les 5 suites de tests
node tools/build-app-html.js      # rÃ©gÃ©nÃ¨re app.html depuis le canvas
```
