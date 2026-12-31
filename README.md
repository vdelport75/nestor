# Nestor

Application française de planification de menus et de courses pour la famille.

## Versions disponibles

- `index.html` : prototype autonome initial de présélection par swipe. Ouvrir directement dans un navigateur, sans build.
- `vibe/nestor-menu-courses/CANVAS.md` : version avancée actuellement utilisée dans le Canvas Vibe. Elle enchaîne le swipe, l’assemblage de 5 dîners et 2 déjeuners pour 2, la validation globale du menu, le calcul des quantités, la gestion des stocks, des magasins, des prix facultatifs et l’export au format Google Keep.

## Tests

Les tests ne nécessitent aucune dépendance externe :

```bash
node tests/menu-courses.test.js
node tests/click-test.js
```

Ou :

```bash
npm test
```

Ils couvrent les recettes, la mise à l’échelle des portions, l’agrégation, la soustraction des stocks, les magasins, l’export Keep, 4 096 scénarios de shortlist et le gestionnaire réel du bouton de validation.

## Limites connues

- Les photos proviennent d’URLs distantes ; un navigateur ou une preview peut les bloquer pour des raisons de CSP ou de CORS. Le lien source reste alors disponible.
- Aucune donnée n’est envoyée automatiquement vers Drive, Sheets, Keep ou un autre service.
- Les quantités explicitement inconnues restent bloquées avant l’export et doivent être saisies.
- Aucun prix n’est inventé ; le budget n’apparaît que si l’utilisateur saisit les prix.
- La racine GitHub Pages continue de servir l’ancien prototype autonome ; la version avancée est fournie comme source React destinée au runtime Canvas de Vibe.
