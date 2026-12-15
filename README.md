# Les Limbes

Projet de cours (UTLN S5, dispositif interactif) réalisé avec Babylon.js.

Le joueur se réveille sans mémoire dans un couloir blanc infini, façon « limbes ». Un wagon blanc,
sur des rails blancs, l'amène devant des tableaux dans lesquels il peut entrer :
*Le Voyageur contemplant une mer de nuages* (Friedrich), *La Nuit étoilée* (Van Gogh) et
*Pandémonium* (John Martin). Chaque tableau lui rend une couleur ; le wagon et les rails se colorent
et l'emmènent plus loin, jusqu'au levier qui ouvre la porte de la lumière.

Le design complet est dans [`docs/GAME_DESIGN.md`](docs/GAME_DESIGN.md).

## Lancer le jeu

Prérequis : [Node.js](https://nodejs.org/) (version LTS récente).

```bash
npm install
npm run dev      # serveur de développement, puis ouvrir l'URL affichée (http://localhost:5173)
npm run build    # vérification TypeScript + build de production dans dist/
npm run preview  # sert le build de production
```

## Contrôles

ZQSD / flèches : se déplacer · souris : caméra (cliquer dans la page pour verrouiller le pointeur) ·
Espace : sauter · E : interagir · clic gauche : tirer.
