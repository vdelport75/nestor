# Nestor Menus

Prototype français de présélection visuelle de recettes pour Nestor : 12 cartes à faire glisser, une shortlist éditable et les liens vers les recettes sources.

## Version autonome

Ouvrir `index.html` dans un navigateur récent. Aucun build ni serveur n’est nécessaire.

- Glisser une carte à droite pour la retenir, à gauche pour l’écarter.
- Utiliser les boutons ou les flèches du clavier comme alternatives.
- Relire et modifier la shortlist à la fin.
- Ouvrir ou copier le lien de la recette source depuis chaque carte.

## Source du canvas Vibe

`vibe/CANVAS.md` contient la version React destinée au runtime Canvas de Vibe, avec Framer Motion et les classes Tailwind utilisées par le prototype.

## État actuel des photos

Les photos sont chargées depuis leurs URLs d’origine. La preview Vibe peut bloquer ces images distantes pour des raisons de CSP ou de CORS ; le prototype tente alors de les télécharger et de les incorporer dans la page. Si cela échoue, un message explicite s’affiche et le lien source reste disponible.

L’affichage des photos dans la preview Vibe n’est pas encore validé. Aucun fichier image local n’est inclus dans ce dépôt.

## Données et confidentialité

Le swipe n’écrit dans aucun service externe : pas d’envoi vers Google Drive, Google Sheets, Google Keep ou Knowledge. Les décisions restent dans l’état local de la page. Le menu final, l’historisation et la liste de courses nécessitent une validation ultérieure.
