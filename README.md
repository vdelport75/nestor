# Nestor : menus & courses

Assistant de planification de repas pour la famille (2 parts par défaut) :
génération d'un menu hebdomadaire (5 dîners + 2 déjeuners), liste de courses
agrégée par magasin avec stocks déduits, export texte pour Google Keep, et
historique local des menus passés avec rotation anti-répétition.

## Contenu

- `vibe/nestor-menu-courses/CANVAS.md` — application React mono-fichier (canvas Vibe).
- `app.html` — build autonome déployable tel quel (voir Déploiement).
- `tools/build-app-html.js` — régénère `app.html` depuis le canvas.
- `tools/weekly-recipes.js` — génère `data/week.json` (menu de la semaine) depuis une banque de recettes en ligne.
- `tools/export-embedded.js` — exporte le catalogue embarqué du canvas vers `tools/embedded-recipes.json` (repli hors ligne).
- `data/week.json` — menu de la semaine en cours (lu par l'app, même origine).
- `data/signatures.json` — recettes signatures qui reviennent régulièrement (2 par semaine, en rotation).
- `data/history.json` — historique des ids retenus par semaine (évite les répétitions).
- `tests/` — tests Node sans dépendance (`npm test`).

## Règles métier codifiées

- 5 dîners + 2 déjeuners, 2 parts, ajustables.
- Magasins : CARREFOUR, PICARD (purée prête), MARCHÉ (fruits/frais).
- Export Keep : texte brut, sections en MAJUSCULES, une ligne par article,
  stocks soustraits, aucun prix ni quantité inventé.
- Contraintes : pas d'ail/oignon/échalote/poireau, pas de lait de vache
  (laits végétaux OK, chèvre/feta tolérés), gluten surveillé, féculents variés,
  ≤ 30 min sauf exception explicite, pas d'omelette, max 1 repas PST/semaine.
- Historique, notes (étoiles) et signatures locales 100 % en localStorage :
  aucune donnée envoyée ailleurs, aucune écriture auto dans Drive/Sheets/Keep.

## Menu hebdomadaire automatique (banque de données)

Chaque **mercredi** (cron GitHub Actions, 17h UTC), le workflow
`.github/workflows/weekly-recipes.yml` exécute `tools/weekly-recipes.js` :

1. **Spoonacular** (si le secret `SPOONACULAR_KEY` est renseigné) :
   `complexSearch` avec `maxReadyTime=30`, `license=true` ( seules les recettes
   à licence ouverte sont retenues, pour un affichage avec attribution conforme),
   `excludeIngredients=garlic,onion,shallot,leek,...`, tri popularité, puis
   re-filtre fin côté script (allium, lait de vache, omelette, gluten, PST).
   Le score Spoonacular (`spoonacularScore`, /100) et les likes servent à classer
   les « bien notées », les photos (`image`) sont celles de la banque.
2. **Repli TheMealDB** (clé test publique `1`, licence CC BY) si Spoonacular est
   indisponible ou sans clé.
3. **Repli hors ligne** : le catalogue embarqué (`tools/embedded-recipes.json`).

Le script écrit `data/week.json` (7 repas + réserve + signatures) et met à jour
`data/history.json`, puis commit sur `main`. L'app lit `data/week.json` à
l'ouverture (même origine, aucun souci de CORS, aucune clé exposée côté client) ;
si le fichier est absent ou périmé (> 10 jours), elle retombe sur le catalogue
embarqué. Un repli manuel est possible : `workflow_dispatch` sur le workflow.

### Configurer la clé Spoonacular (gratuit)

1. Créer un compte sur <https://spoonacular.com/food-api> (email, clé « Free » ~50 points/jour).
2. Dans ce dépôt GitHub : **Settings → Secrets and variables → Actions → New repository secret**,
   nom `SPOONACULAR_KEY`, valeur = la clé API.
3. Le prochain mercredi, le menu sera généré via Spoonacular (notes + temps ≤ 30 min).

Sans la clé, le pipeline tourne déjà avec TheMealDB (photos + CC BY, sans notes).

### Traduction en français (optionnel)

Les recettes Spoonacular/TheMealDB arrivent en anglais : le script traduit en
français les repas retenus (titre, ingrédients, étapes, tags) avant d'écrire
`data/week.json`, pour que l'app et la liste de courses restent homogènes
(le classement des courses se fait sur des mots-clés français).

- Avec le secret `MISTRAL_API_KEY` (même manip que `SPOONACULAR_KEY` : ta clé
  Mistral existante suffit) : traduction via l'API Mistral, meilleure qualité.
- Sans ce secret : repli gratuit [MyMemory](https://mymemory.translated.net) (aucune clé).
- Pour désactiver : `NESTOR_TRANSLATE=0` dans le workflow, ou `--no-translate` en local.

La traduction n'est jamais bloquante : en cas de panne du traducteur, le texte
anglais est conservé et le menu est quand même généré et commité.

### Recettes signatures

`data/signatures.json` liste les plats « signatures » (lasagnes épinards-chèvre,
one-pots, galettes...) : 2 d'entre elles reviennent chaque semaine en rotation.
Éditer ce fichier sur GitHub (30 s) suffit ; dans l'app, « Copier la fiche
signature » prépare la fiche JSON à y coller.

## Source de recettes embarquées

18 recettes : 12 Jow + 6 [TheMealDB](https://www.themealdb.com) (base ouverte,
photos réelles, licence CC BY, attribution affichée dans l'app). Les données
Spoonacular affichées dans l'app comportent le crédit de chaque recette et un
lien retour vers spoonacular.com/food-api (condition du plan gratuit).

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
npm test                          # lance les 7 suites de tests
node tools/build-app-html.js      # régénère app.html depuis le canvas
node tools/export-embedded.js    # ré-exporte le catalogue embarqué
node tools/weekly-recipes.js --source=embedded   # seed de data/week.json hors ligne
node tools/weekly-recipes.js --dry-run            # teste une génération sans écrire
```

## Documentation

### Confidentialité
Drive, Sheets et Keep ne sont jamais modifiés automatiquement par l’app :
les choix, notes, signatures locales, historique et menu en cours restent en
localStorage, sur l’appareil uniquement. La liste de courses est seulement
copiée ou téléchargée après validation explicite.

### Sources des recettes
Menu de la semaine généré via Spoonacular (recettes à licence ouverte, crédit
et lien source sur chaque fiche), repli TheMealDB (CC BY), puis catalogue
embarqué Jow/TheMealDB. Données : https://spoonacular.com/food-api.
Les titres, ingrédients et étapes sont traduits en français à la génération du
menu (voir `tools/weekly-recipes.js`) : le panneau « Voir la recette » de l’app
affiche directement la recette en français. Le lien « fiche source » ouvre la
page originale via le proxy Google Translate en français
(`translate.google.com/translate?sl=auto&tl=fr&u=...`) ; le bouton « Copier le
lien » conserve l’URL originale pour l’attribution.

### Post-sélection (retrouver les recettes après les courses)
À la validation du menu, celui-ci est mémorisé localement
(`nestor.lastmenu.v1`). Au rechargement de l’app, si le menu de la semaine
courante existe encore, un bouton « Reprendre le menu de la semaine » mène
directement à l’étape Courses, dont le récap affiche chaque repas avec sa
recette dépliable (ingrédients + étapes). Les semaines passées restent dans
l’historique local de l’étape shortlist (export/import JSON manuel).
