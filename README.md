# Nestor

Application franÃ§aise de planification de menus et de courses pour la famille.

## Versions disponibles

- `index.html` : prototype autonome initial de prÃ©sÃ©lection par swipe. Ouvrir directement dans un navigateur, sans build.
- `vibe/nestor-menu-courses/CANVAS.md` : version avancÃ©e actuellement utilisÃ©e dans le Canvas Vibe. Elle enchaÃ®ne le swipe, lâassemblage de 5 dÃ®ners et 2 dÃ©jeuners pour 2, la validation globale du menu, le calcul des quantitÃ©s, la gestion des stocks, des magasins, des prix facultatifs et lâexport au format Google Keep.

## v3 (0.4.0) : rÃ©invention hebdomadaire et historique local

- **Historique local** : chaque menu validÃ© peut Ãªtre mÃ©morisÃ© (case Â« MÃ©moriser ce menu Â», cochÃ©e par dÃ©faut) dans le **localStorage du navigateur uniquement**. Rien nâest envoyÃ© Ã  Drive, Sheets, Keep, Knowledge ou un autre service.
- **Anti-rÃ©pÃ©tition** : les recettes vues les 2 derniÃ¨res semaines sont Ã©vitÃ©es autant que possible ; une rotation dÃ©terministe par semaine (lundi ISO) fait varier les propositions dâune semaine Ã  lâautre.
- **Gestion de lâhistorique** : panneau Ã  lâÃ©tape shortlist (semaines prÃ©cÃ©dentes, recettes affichÃ©es), export/import en fichier JSON manuel, effacement en deux clics. PlafonnÃ© Ã  12 semaines.
- Le calcul de semaine est alignÃ© sur les lundis (ISO), testÃ© aux changements de mois et dâannÃ©e.

## AmÃ©liorations de la v2 (qualitÃ©, UX/UI, sÃ©curitÃ©)

- **Robustesse** : `ErrorBoundary` React (Ã©cran dâerreur propre au lieu dâun Ã©cran blanc), bouton de validation testÃ© sur 4 096 scÃ©narios, boutons dâexport qui expliquent toujours pourquoi lâexport est bloquÃ© au lieu dâÃªtre silencieux, focus dÃ©placÃ© sur le contenu Ã  chaque changement dâÃ©tape.
- **AccessibilitÃ©** : lien Â« Aller au contenu Â», `aria-current="step"` sur les Ã©tapes, `aria-live` sur les statuts, `role="alert"` sur les erreurs, `role="status"` sur les avertissements, `inputMode="decimal"` sur les champs numÃ©riques, focus visible renforcÃ©, respect de `prefers-reduced-motion` (swipe et animations).
- **SÃ©curitÃ© / confidentialitÃ©** : plus aucun `fetch` CORS ni `FileReader` sur les photos (balise `<img>` directe avec `referrerPolicy="no-referrer"`, chargement paresseux), `rel="noreferrer noopener"` sur les liens externes, aucune donnÃ©e envoyÃ©e automatiquement vers Drive, Sheets, Keep ou tout autre service, aucune donnÃ©e de santÃ© stockÃ©e.
- **RÃ¨gles mÃ©tier codifiÃ©es** : auto-remplissage limitÃ© aux recettes â¤ 30 min sans exception ni risque Ã©levÃ©, avertissements visibles avant validation (recette en double, fÃ©culent rÃ©pÃ©tÃ© plus de 2 fois, plus dâun repas PST par semaine, repas > 30 min), les recettes dÃ©jÃ  prÃ©vues sont dÃ©sactivÃ©es dans les listes dÃ©roulantes, les quantitÃ©s personnalisÃ©es sont rÃ©initialisÃ©es quand on change une recette ou les parts.
- **Achats** : gestion des achats minimum en vrac (`minPurchase`, suffixe Â« vrac Â»), agrÃ©gation par magasin + format, export Â« AUCUN ACHAT Â» quand les stocks couvrent tout.

## Tests

Les tests ne nÃ©cessitent aucune dÃ©pendance externe :

```bash
node tests/menu-courses.test.js   # couche donnÃ©es (recettes, agrÃ©gation, stocks, export Keep)
node tests/click-test.js          # gestionnaire rÃ©el du bouton de validation, 4 096 scÃ©narios
node tests/quality-v2.test.js     # rÃ¨gles mÃ©tier v2 (Ã©ligibilitÃ© auto, avertissements, vrac, AUCUN ACHAT)
node tests/headless-flow.test.js  # flux complet simulÃ© de bout en bout (swipe -> menu -> courses -> copie -> historique)
node tests/history.test.js        # semaines ISO, stockage local, anti-rÃ©pÃ©tition, rotation hebdomadaire
```

Ou :

```bash
npm test
```

Ils couvrent les recettes, la mise Ã  lâÃ©chelle des portions, lâagrÃ©gation, la soustraction des stocks, les magasins, lâexport Keep, 4 096 scÃ©narios de shortlist, le gestionnaire rÃ©el du bouton de validation un parcours utilisateur complet simulÃ© sans navigateur, et la couche historique (semaine ISO, anti-rÃ©pÃ©tition, rotation).

## Limites connues

- Les photos proviennent dâURLs distantes ; un navigateur ou une preview peut les bloquer (un repli texte est prÃ©vu). Le lien source reste alors disponible.
- Aucune donnÃ©e nâest envoyÃ©e automatiquement vers Drive, Sheets, Keep ou un autre service.
- Les quantitÃ©s explicitement inconnues restent bloquÃ©es avant lâexport et doivent Ãªtre saisies.
- Aucun prix nâest inventÃ© ; le budget nâapparaÃ®t que si lâutilisateur saisit les prix.
- La racine GitHub Pages continue de servir lâancien prototype autonome ; la version avancÃ©e est fournie comme source React destinÃ©e au runtime Canvas de Vibe.
