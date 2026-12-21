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

Le build tient dans un seul fichier, `dist/index.html` (code, modèles et images compris) : il s'ouvre d'un
double-clic, sans serveur ni installation.

## Contrôles

ZQSD / flèches : se déplacer · souris : caméra (cliquer dans la page pour verrouiller le pointeur) ·
Espace : sauter · E : interagir (monter / descendre du wagon, entrer / sortir d'un tableau, ramasser) ·
clic gauche : tirer de la peinture, tirer le levier · 1 / 2 / 3 ou molette : mode de tir (La Nuit étoilée,
combat contre Satan).

## Déroulement d'une partie

1. **Couloir** : monter dans le wagon (E). Il s'arrête devant le premier tableau ; descendre et entrer dans le cadre.
2. **Friedrich** : gravir la montagne par le sentier en spirale, à travers la mer de nuages et les rafales
   de vent. Au sommet, monter sur le rocher en avancée : on devient le voyageur du tableau. Ramasser ensuite
   le pistolet à peinture et l'éclat vert, puis sortir par le cadre doré (il n'apparaît qu'une fois le pistolet ramassé).
3. **Van Gogh** : le tableau vivant se fige ; lui redonner vie au pistolet, librement (1 / 2 / 3 ou molette :
   tourbillon, étoile, couleur), dans le ciel, sur les maisons, le cyprès, le sol. Après 2 minutes, l'éclat
   jaune apparaît près du cadre : on part quand on veut.
4. **Martin** : fuir l'enfer en gravissant le palais par ses escaliers de colonnes, avant que la lave qui
   monte ne rattrape le joueur (sinon retour au dernier palier). Repousser les diablotins au pistolet (deux tirs).
   Au sommet, les deux diablotins abattus, **Satan** attaque : foudre annoncée au sol, boules de feu (on peut les
   abattre). 20 tirs en 3 phases : à découvert, bouclier de flammes à briser, furieux. Tirs spéciaux rendus par les
   tableaux : [1] vent des sommets, [2] étoile guide. 5 vies ; à zéro, le combat recommence, sans game over.
   L'éclat rouge et le cadre de sortie n'apparaissent qu'à sa mort.
5. **Fin** : le wagon va jusqu'au bout du couloir. Cliquer sur le levier ouvre la porte ; la franchir.

Chaque couleur ramassée colore le wagon et les rails, et débloque l'arrêt suivant.
À pied, un mur de brume empêche de s'éloigner du wagon ; il recule quand le wagon repart.

Trois parties types, à rejouer avant un rendu : [`docs/SCENARIOS.md`](docs/SCENARIOS.md).

## Correspondance avec le barème

| Critère | Où |
|---|---|
| Personnage au clavier + caméra | `src/painting/player.ts` (déplacement, strafe, saut, collisions, caméra anti-mur) |
| Levier cliquable et animé → porte | `lever.ts`, `door.ts`, `game/lever_controls.ts` |
| Rail : notre `Path3D` + `ExtrudeShape` | `rails.ts` (courbes, montée, descente au puits, looping) |
| Wagon fluide, monter / descendre | `wagon.ts`, `game/wagon_onRails.ts`, `game/wagon_board.ts` |
| Systèmes de particules | brume (`particles.ts`, `mist_wall.ts`), nuages, braises, fumée, éclaboussures, traînées de feu, mort des diablotins et de Satan |
| ≥ 2 sources de lumière | spots des cadres, lumière du fond, lanterne du wagon, puits, lumières de chaque tableau |
| GLB importé et animé | baleines et papillons du couloir (`corridor/whales.ts`, `corridor/butterflies.ts`) |
| Interactions autres que le levier | wagon, entrée / sortie des tableaux, ramassage, tir au pistolet (3 modes pour ranimer La Nuit étoilée, diablotins, combat contre Satan) |
| ≥ 20 décorations, ≥ 4 modèles | colonnes, arches, nervures, bancs, panneaux, cadres (+ rochers, sapins, maisons, colonnes du palais) |
| Élément au loin qui attire l'œil | la lumière au fond du couloir (`corridor/far_light.ts`) |

## Réglages

Toutes les constantes sont dans `src/painting/config.ts`. L'objet `DEBUG` permet notamment de débloquer
tous les arrêts, de passer l'écran titre ou d'afficher l'inspecteur Babylon ; `ATMOSPHERE.DOF_ENABLED` active
la profondeur de champ (coûteuse).

## Crédits

- Tableaux : domaine public, voir [`public/paintings/CREDITS.md`](public/paintings/CREDITS.md).
- Modèles 3D importés : CC-BY 4.0, voir [`public/models/CREDITS.md`](public/models/CREDITS.md).
