# Nestor : menus & courses

Assistant de planification de repas pour la famille (2 parts par défaut) :
génération d'un menu hebdomadaire (5 dîners + 2 déjeuners), liste de courses
agrégée par magasin avec stocks déduits, export texte pour Google Keep, et
historique local des menus passés avec rotation anti-répétition.

## Contenu

- `vibe/nestor-menu-courses/CANVAS.md` — application React mono-fichier (canvas Vibe).
- `app.html` — build autonome déployable tel quel (voir Déploiement).
- `tools/build-app-html.js` — régénère `app.html` depuis le canvas.
- `tests/` — tests Node sans dépendance (`npm test`).

## Règles métier codifiées

- 5 dîners + 2 déjeuners, 2 parts, ajustables.
- Magasins : CARREFOUR, PICARD (purée prête), MARCHÉ (fruits/frais).
- Export Keep : texte brut, sections en MAJUSCULES, une ligne par article,
  stocks soustraits, aucun prix ni quantité inventé.
- Contraintes : pas d'ail/oignon/échalote/poireau, pas de lait de vache
  (laits végétaux OK, chèvre/feta tolérés), gluten surveillé, féculents variés,
  ≤ 30 min sauf exception explicite, pas d'omelette, max 1 repas PST/semaine.
- Historique 100 % local (localStorage `nestor.history.v1`) : aucune donnée
  envoyée ailleurs, aucune écriture auto dans Drive/Sheets/Keep.

## Source de recettes

18 recettes : 12 Jow + 6 [TheMealDB](https://www.themealdb.com) (base ouverte,
photos réelles, licence CC BY, attribution affichée dans l'app). L'API publique
utilise la clé de test `1` (développement uniquement) ; une clé supporter est
requise pour une diffusion publique de l'API.

## Déploiement

1. **Canvas Vibe** (recommandé) : ouvrir le canvas « Nestor : menus & courses »
   et partager le lien.
2. **GitHub Pages** : Settings → Pages → branche `main`, racine `/`, puis
   ouvrir `https://vdelport75.github.io/nestor/app.html`. Chaque push sur
   `main` redéploie automatiquement (~1 min).
3. **Fichier local / hébergement statique** : ouvrir `app.html` dans un
   navigateur, ou déposer le fichier sur Netlify Drop, Vercel, etc.
   Les CDN (React, Tailwind, Framer Motion) sont chargés par le navigateur ;
   les données restent en localStorage.

## Développement

```bash
npm test                          # lance les 5 suites de tests
node tools/build-app-html.js      # régénère app.html depuis le canvas
```
