# CLAUDE.md — « Les Limbes » (projet Babylon.js, niveau wagon)

Projet de cours (UTLN S5, dispositif interactif) : améliorer le niveau « wagon / rails » vu en cours.
Rendu prévu **début janvier 2027**. Le design complet est dans `docs/GAME_DESIGN.md` : le lire avant
de coder une fonctionnalité de gameplay.

## Le jeu en bref

Le joueur se réveille sans mémoire dans un **couloir blanc infini, façon « limbes »** (arcades, colonnes,
brume lumineuse, une lumière au fond qu'on n'atteint jamais). Un **wagon blanc** sur des **rails blancs**
l'amène devant des **tableaux** dans lesquels il entre et se balade librement. Chaque tableau rend
**une couleur** ; le wagon et les rails se colorent et le wagon peut aller jusqu'au tableau suivant.
Après le 3ᵉ tableau, un **levier** ouvre la **porte** derrière laquelle se trouve la lumière. Fondu au blanc, fin.

Tableaux, dans cet ordre :
1. *Le Voyageur contemplant une mer de nuages* (Friedrich) → **vert**. Tutoriel : ascension d'une montagne dans la mer de nuages, rafales de vent, plan du voyageur au sommet, pistolet à peinture.
2. *La Nuit étoilée* (Van Gogh) → **jaune/bleu**. Atelier libre : le tableau vivant se fige en toile écrue ; le pistolet (modes tourbillon / étoile / couleur) lui redonne vie où l'on tire. Sortie au choix après 2 min.
3. *Pandémonium* (John Martin) → **rouge**. Fuir l'enfer : gravir le palais par des escaliers de colonnes, la lave qui monte aux trousses, diablotins à repousser au pistolet, Satan géant en phare. Au sommet, sous les éclairs : **Satan, boss de fin** (foudre annoncée au sol, boules de feu, 20 tirs en 3 phases : à découvert, bouclier de flammes, furieux ; les couleurs des tableaux deviennent des tirs spéciaux). La sortie n'apparaît qu'à sa mort.

## Dépôt Git

- Repo : https://github.com/ZeiMox/jeu (branche `main`).
- Mise en place initiale (repo encore vide) : copier le projet de base du cours (`src/`, `public/`,
  `index.html`, `package.json`, `package-lock.json`, `tsconfig.json`) + `CLAUDE.md` + `docs/`, ajouter un
  `.gitignore` (`node_modules/`, `dist/`, `.env`) et un `README.md` court, puis :

  ```bash
  git init
  git add .
  git commit -m "Projet de base + CLAUDE.md + game design"
  git branch -M main
  git remote add origin https://github.com/ZeiMox/jeu.git
  git push -u origin main
  ```
- Ensuite : un commit par étape de la feuille de route (ou par sous-fonctionnalité), messages en français.
- Ne jamais committer `node_modules/`, `dist/` ni `.env`.

## Stack et commandes

- TypeScript + Vite + Babylon.js (`@babylonjs/core` v9), inspector en debug. Havok est présent mais pas obligatoire.
- `npm run dev` pour développer, `npm run build` (= `tsc && vite build`) doit passer **sans erreur ni warning TS**.
- `tsconfig` strict sur l'inutilisé : `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`
  (→ `import { type X }` pour les types), imports avec extension `.ts`.
- Assets statiques dans `public/` (servis depuis `/`).
- **Le build doit s'ouvrir d'un double-clic** (`file://`, consigne du rendu) : `vite.config.ts` intègre tout dans un seul
  `dist/index.html`. Un nouvel asset doit avoir son chemin écrit dans `config.ts` et son extension dans `MIME`.
- Avant un rendu : rejouer `docs/SCENARIOS.md`. Le dossier `rendu/` (hors Git) contient ce qui part dans le zip.

## Barème (à garder en tête à chaque étape)

Éliminatoire si absent ou bugué (0 pt mais obligatoire) :
- Personnage contrôlable au clavier + caméra jouable.
- Levier **cliquable et animé** qui ouvre une porte placée entre le début et la fin du jeu.
- Rail construit via **notre propre path** (`Path3D`) + **extrusion** (`MeshBuilder.ExtrudeShape`). Ne pas réutiliser le path du cours.
- Wagon qui se déplace **de façon fluide** sur les rails, avec un moyen de monter et de descendre.
- Au moins un **système de particules**.
- **Aucun bug technique ni de gameplay.**

Points : rail complexe et agréable (courbes, dénivelés, pas un couloir tout droit) · wagon designé dans le thème ·
≥ 2 sources de lumière · ≥ 1 GLB importé **et animé** · ≥ 1 interaction autre que le levier ·
≥ 20 décorations dont ≥ 4 modèles différents · un élément au loin qui attire l'œil (la lumière du fond).

## Conventions du code (reprises du projet du cours, à respecter)

- **Un fichier = un élément** (`wagon.ts`, `door.ts`…). Il construit ses meshes sous un `TransformNode`
  « root » exporté et **exporte ses fonctions de contrôle** (`openDoor()`, `startParticles()`…).
- **Toutes les constantes dans `config.ts`** : un objet en MAJUSCULES par élément (`WAGON`, `DOOR`…),
  déstructuré en haut du fichier qui l'utilise. Pas de nombre magique dans le code.
- **Hooks** : `hooksRenderLoop` (`controls/refresh.ts`), `hooksKeyboard` (`controls/keyboard.ts`),
  `hooksMouseMove` / `hooksMouseClick` (`controls/mouse.ts`). Ce sont des `Map` dont la clé est `'element.action'`.
  Chaque module s'y branche ; ne pas ajouter d'`onBeforeRenderObservable` sauvage.
- **`game/`** contient la logique qui relie deux éléments (collision wagon/joueur, progression…).
- **`main.ts`** active les modules par simples `import`.
- Meshes nommés `element.partie` (ex. `wagon.hitbox`, `corridor.column`).
- Commentaires **en français**, sections `/* TITRE */`, une ligne de commentaire au-dessus de chaque bloc.
- Décors répétés en **instances** (`createInstance`), comme les traverses dans `rails.ts`.
- Le code du cours (`src/courses/`, `src/wagon/`) a été retiré du dépôt : le jeu ne s'en servait pas (il reste dans l'historique Git).

## Architecture

```
src/
  main.ts
  painting/
    base.ts               moteur, scène, caméra, highlight layer
    config.ts             toutes les constantes
    controls/             keyboard.ts, mouse.ts, refresh.ts (repris du cours)
    player.ts             déplacements ZQSD/flèches + strafe, saut, collisions, caméra anti-mur
    player_body.ts        silhouette humaine très fine, blanc immaculé, sans visage ni sexe, animée en code ; se colore comme le wagon
    wagon.ts              wagon blanc thème limbes, se colore au fil des couleurs récupérées
    rails.ts              notre path + extrusion + traverses, blanc → coloré
    lever.ts, door.ts     sortie au bout du couloir (porte avant la lumière)
    particles.ts          poussière / brume
    brush.ts              texture de coups de pinceau (générée en code), projetée en triplanaire sur les matériaux
    paint_filter.ts       post-traitement peinture : filtre de Kuwahara, touches déformées, grain de toile
    weapon.ts             pistolet à peinture
    hud.ts                pastilles de couleurs, messages « [E] … », barre de Satan, modes de tir
    atmosphere.ts         lumière ambiante, brouillard, distance de vue, bloom ; atmosphère propre à chaque zone
    mist_wall.ts          mur de brume qui empêche de s'éloigner du wagon à pied
    models.ts             chargement des GLB animés
    overlay.ts, screens.ts  image plein écran des transitions ; écran titre, fondu blanc, écran de fin
    corridor/
      corridor.ts         module d'arcade répété, voûte, sol, bancs, brume au sol, lumière du fond qui recule
      frames.ts           cadres des tableaux = points d'entrée
      pit.ts              puits rouge sous le couloir (tableau 3)
      far_light.ts        lumière du fond, qui recule avec le joueur
      whales.ts, butterflies.ts  GLB animés sous la voûte
    paintings/
      zone.ts             outil commun : créer une zone, l'activer, appliquer son atmosphère, point de vue d'entrée
      color_shard.ts      éclat de couleur à ramasser
      painted_rock.ts     rochers peints (Friedrich, Martin)
      sky.ts, swirl_sky.ts  ciels : dégradé peint, ciel tourbillonnant (shader)
      friedrich.ts
      friedrich_traveler.ts  le voyageur
      vangogh.ts
      martin.ts
      martin_demons.ts    diablotins des terrasses
      martin_boss.ts      Satan : phare au loin, puis boss de fin (vol, auréole, foudre, boules de feu)
    game/
      title.ts            lancement : écran titre, puis la main au joueur
      interactions.ts     toutes les actions de la touche E
      wagon_board.ts      monter / descendre avec E
      wagon_onRails.ts    déplacement, arrêts devant les tableaux, limite de progression
      painting_enter.ts   entrée / sortie des tableaux (fondu « Link Click »)
      color_progress.ts   couleur ramassée → wagon/rails colorés → arrêt suivant débloqué
      paint_style.ts      rendu peinture (pinceau + filtre) activé dans les tableaux, coupé dans les limbes
      weapon_hits.ts      impacts : décor et ciel à ranimer (Van Gogh), diablotins et Satan (Martin)
      lever_controls.ts   clic levier → animation → porte
      ending.ts           avance vers la lumière, fondu au blanc, écran titre
```

## Décisions techniques

- **Une seule scène.** Chaque tableau est une **zone** placée loin du couloir (ex. décalée de 1000 unités),
  sous son propre root. Seule la zone active est `setEnabled(true)` (perf).
- **Atmosphère par zone** : en entrant ou en sortant, on applique `fogColor`, `fogDensity`, `clearColor`,
  les intensités de lumière et les réglages du pipeline propres à la zone (voir `atmosphere.ts` du cours).
- **Entrée dans un tableau** : E devant le cadre → l'image 2D du tableau remplit l'écran → téléportation
  au point de vue du peintre → l'image s'estompe sur la scène 3D → le joueur reprend la main.
  Sortie par un cadre/portail dans la zone, même effet à l'envers.
- **Rail** : un seul path complet, nous-même, avec courbes et dénivelés (il serpente entre les colonnes,
  monte au-dessus des arcades). Le tronçon vers le tableau 3 **descend** sous le sol du couloir, dans un
  puits de plus en plus sombre et rouge (on quitte le blanc pur pour l'enfer). Après le rouge, le dernier
  tronçon **remonte** vers la lumière (looping si possible) jusqu'à la porte.
  Une liste d'**arrêts** (`t` entre 0 et 1 sur le path), un devant chaque cadre plus la porte. Le wagon
  ne peut pas dépasser l'arrêt débloqué par la progression des couleurs. Accélération/décélération
  douces aux arrêts.
- **Wagon** : **construit en code** (MeshBuilder, pas d'import), inspiré d'un chariot de mine style Gringotts
  sans le copier : châssis bois/métal, grandes roues à rayons (instances), lanternes à l'avant (émissives,
  éventuellement une petite point light), place pour le joueur. Pièces regroupées sous `wagonRoot` ;
  écartement des rails (`RAILS.GAUGE`) calé sur les roues. Hitbox = boîte simple. Matériaux **blanc limbes** au départ.
- **Couleurs** : wagon et rails démarrent blanc limbes ; chaque couleur récupérée anime (lerp) une partie
  de leurs matériaux vers la couleur. Le pistolet tire la dernière couleur obtenue.
- **Mur de brume** : à pied, le joueur ne peut pas s'éloigner du wagon. Une brume dense
  (particules + barrière invisible) le bloque un peu après l'arrêt du wagon et recule quand le wagon repart.
  Impossible de rejoindre un tableau ou la porte sans le wagon.
- **Distance de vue** : dans le couloir, la caméra ne dessine pas au-delà de `ATMOSPHERE.VIEW_DISTANCE` (tout y est
  effacé par le brouillard) ; dans les tableaux, vue normale.
- **Lumières réelles dans le couloir** : des spots/point lights au-dessus des cadres (la `HemisphericLight`
  ambiante ne compte pas comme source de lumière du décor).
- **Couloir infini** : brouillard dense + module d'arcade répété en instances + lumière émissive au fond
  qui recule quand on avance. Elle s'arrête derrière la porte à la fin.
- **Depth of field** : activable/désactivable dans `config.ts` (coûteux sur les PC de l'école).
- **Look « peinture »**, **dans les tableaux seulement** (les limbes restent lisses, `game/paint_style.ts`) :
  couleurs plates + deux couches générées en code (aucune image téléchargée) :
  `brush.ts` (plugin de matériau : coups de pinceau projetés selon les axes du monde sur tout `StandardMaterial`
  éclairé sans texture) et `paint_filter.ts` (post-traitement : filtre de Kuwahara qui regroupe l'image en touches,
  grain et trame de toile). Réglages dans `PAINT_FILTER` et `BRUSH` (`config.ts`), désactivables (`ENABLED`).
  Pas d'effet de bruit fixé à l'écran qui « nagerait » avec la caméra (hors grain de toile). Bloom fort.
- **Pas de game over** : une chute (brume, lave) fait réapparaître au dernier point sûr ; un démon qui
  touche le joueur le repousse.

## Bugs connus du code du cours (corrigés dans nos copies)

- `lever.ts` et `game/lever_controls.ts` n'existent pas (seule la config `LEVER` est là).
- `player.ts` : pas de strafe, pas de saut, pas de collisions ; la caméra traverse les murs.
- `setOnBoard()` fait `wagonHitbox.dispose()` → impossible de remonter dans le wagon.
- `setOnBoard()` fait `playerRoot.position = wagonRoot.position` (même référence de Vector3) : fragile,
  utiliser un parentage ou `copyFrom` chaque frame.
- `wagon_onRails.ts` : roule d'une traite jusqu'au bout, pas d'arrêts.
- Montée au simple contact : remplacer par la touche E.

## Contrôles

ZQSD + flèches (déplacement) · souris (caméra, pointer lock au clic) · Espace (saut) ·
E (monter/descendre, ramasser, entrer/sortir d'un tableau) · clic gauche (tirer) · 1/2/3 ou molette (mode de tir : Van Gogh, combat contre Satan) · clic sur le levier.

## Feuille de route

Avancer dans l'ordre ; chaque étape doit être jouable et sans bug avant de passer à la suivante.
**Stratégie v1 / v2** : faire d'abord une **v1 minimale jouable des 3 tableaux** (décor simple + couleur à
ramasser), **sans aucun modèle importé ni animation importée** : tout en code. Objectif : un jeu complet à rendre. Ensuite seulement, enrichir (ciel shader de Van Gogh,
démons de Martin, voyageur animé…).

1. **Setup** : ajouter `@babylonjs/loaders`, créer `src/painting/` à partir des fichiers utiles de `src/wagon/`,
   brancher `main.ts`.
2. **Joueur** : déplacements complets, saut, collisions, caméra anti-mur.
3. **Couloir des limbes** : arcades, voûte, bancs, cadres, vraies lumières, brume, bloom, lumière du fond.
4. **Rails + wagon** : notre path (montée, descente vers l'enfer, remontée/looping), extrusion, wagon construit
   en code (blanc), monter/descendre avec E, arrêts, mur de brume.
5. **Système de zones + entrée/sortie des tableaux** (avec une zone vide pour tester).
6. **v1 des 3 tableaux** : Friedrich (+ pistolet), Van Gogh, Martin, chacun avec un décor simple et sa couleur.
7. **Fin** : levier, porte, lumière, fondu, écran titre, HUD. → **le jeu est complet et jouable** (seul le GLB animé manque au barème : étape 8).
8. **GLB animé** (obligatoire pour le barème, à faire en premier après la v1) : oiseaux/papillons blancs CC0
   sous la voûte du couloir, importés et animés.
9. **v2 Friedrich** : pitons, mer de nuages, voyageur.
10. **v2 Van Gogh** : ciel tourbillonnant (shader), fenêtres à rallumer au pistolet.
11. **v2 Martin** : lave, braises, éclairs, démons.
12. **Polish** : passe complète sur le barème, chasse aux bugs, `npm run build` propre.

## Assets

- Tableaux : tous dans le domaine public (images de référence et textures OK).
- Modèles importés rangés dans `public/models/<zone>/` (`corridor`, `friedrich`, `vangogh`, `martin`, `common`).
- Modèles GLB : privilégier le CC0 (Quaternius, Kenney, Poly Pizza). Sur Sketchfab, vérifier la licence
  de chaque modèle et noter la source dans `public/models/CREDITS.md`.
