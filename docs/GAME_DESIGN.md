# Game design — « Les Limbes »

## Synopsis

Un personnage qui a tout oublié se réveille dans un couloir qui semble infini. Sur les côtés, des tableaux
comme dans un musée. On peut entrer dans les tableaux et se balader dedans. Objectif : sortir du couloir.
Inspirations : *Link Click* (entrer dans une image et vivre le moment qu'elle montre), les limbes de
*Harry Potter et les Reliques de la Mort, partie 2* (gare blanche et brumeuse).

## Boucle de jeu

1. Réveil au sol dans les limbes, le wagon blanc à côté.
2. E pour monter : le wagon avance **tout seul** jusqu'au tableau suivant et s'arrête.
3. E pour descendre, E devant le cadre pour entrer. Exploration libre du tableau.
4. On récupère **la couleur** du tableau (un éclat de couleur à ramasser avec E).
5. On ressort ; le wagon et les rails se colorent ; on remonte, le wagon va jusqu'au tableau suivant.
6. Après la 3ᵉ couleur, le wagon va jusqu'au bout : **levier** (clic) → la **porte** s'ouvre → on avance vers la
   lumière → fondu au blanc → écran titre. La lumière reste un mystère.

## Le couloir des limbes (hub)

Ambiance : blanc tirant sur le vert menthe pâle, quasi monochrome, rares touches chaudes au bord des lumières.

- Un **très long couloir** (environ 560 m du réveil à la porte, presque 2 minutes de wagon) : on doit sentir
  qu'on marche vers la lumière au bout, qu'elle est loin. Chaque tableau est séparé du suivant par une longue nef ;
  après le looping, une dernière nef de près de 170 m mène tout droit à la porte.
- Enfilade d'**arcades et de colonnes** des deux côtés, **voûte nervurée**, sol clair légèrement brillant.
- Les ouvertures entre les colonnes **brûlent de lumière** (émissif > 1 + bloom fort).
- **Brouillard** dense et clair ; **nappe de brume au sol** (particules larges, lentes, très transparentes).
- **Bancs blancs** entre les colonnes, **cadres dorés/blancs** des tableaux sur les côtés.
- **Lumière au fond** qu'on n'atteint jamais : elle recule quand on avance. C'est l'élément qui attire l'œil.
- Rendu « rêve » : vignette, léger depth of field.
- **Wagon** : fait par nous, en code, **inspiré** d'un chariot de mine style Gringotts sans le copier
  (grandes roues à rayons, lanternes, châssis bois/métal). **Blanc limbes** au départ, puis se colore au fil de la progression.
- Les **rails** sont blancs comme la salle au départ, puis se colorent aussi.
- Le rail serpente entre les colonnes, monte au-dessus des arcades : il doit être plaisant, pas une ligne droite.
- **Descente aux enfers** : le tronçon vers le tableau 3 plonge sous le sol du couloir, dans un puits qui
  passe du blanc pur au sombre et au rouge.
- **Remontée vers la lumière** : après le rouge, le dernier tronçon remonte (looping si possible) jusqu'à la porte.
- **Mur de brume** : à pied, le joueur ne peut pas s'éloigner du wagon ; la brume recule quand le wagon repart.
- **Vraies lumières** : spots au-dessus des cadres, en plus de la lumière ambiante.
- **GLB animé** (ajouté après la v1) : oiseaux ou papillons blancs qui volent sous la voûte.
- La **porte** se trouve au bout du rail, **avant** la lumière.

## Tableau 1 — *Le Voyageur contemplant une mer de nuages* (Caspar David Friedrich, 1818) → vert

- Rôle : **tutoriel** (déplacement, saut, ramassage) et **immersion** : l'immensité de la montagne et de la vue.
- Le joueur arrive au pied d'une grande montagne, **dans la mer de nuages** : il n'y voit presque rien.
  Un **sentier en spirale** monte autour du flanc (≈ 2 min si l'on va vite) : quelques trous à sauter,
  des pierres pour traverser, des rochers à contourner, des sapins qui sortent de la brume.
- Plus il monte, plus la **brume se lève** ; il sort du nuage et découvre la mer de nuages, les pitons et
  les montagnes au loin.
- **Rafales de vent** : annoncées par les nuages qui s'agitent, elles ralentissent la marche et secouent la
  caméra, plus brutalement si l'on reste immobile. Elles ne font jamais tomber.
- Au **sommet**, sur le rocher en avancée : fondu, le joueur **devient le voyageur** du tableau, vu de dos face
  à la mer de nuages (plan contemplatif avec le titre). Ensuite le voyageur reste là, le **pistolet à peinture**
  et l'éclat **vert** apparaissent, et le portail de sortie aussi (pas besoin de redescendre).
  Si l'on revient plus tard, on arrive directement au sommet.
- Chute → retour au dernier point sûr du sentier (jamais un tour plus bas).

## Tableau 2 — *La Nuit étoilée* (Vincent van Gogh, 1889) → jaune/bleu

Une œuvre très personnelle : le tumulte intérieur du peintre face à l'immensité du cosmos. Ici, pas de
consigne ni de modèle à recopier : le joueur est ébahi, puis il peint.

- Décor : village la nuit, église au clocher pointu, collines bleues, grand **cyprès** en flammes au premier plan.
- **Le choc** : en entrant, le tableau est vivant (ciel qui tourbillonne, étoiles, lune, fenêtres allumées) ;
  quelques secondes plus tard, **il se fige** : une toile écrue, à peine esquissée au fusain.
- **Le pistolet redonne vie** là où l'on tire. Trois modes (touches 1 / 2 / 3 ou molette) :
  - **Tourbillon** : dans le ciel, un tourbillon naît et tord les touches de pinceau ; sur une maison, l'église,
    le cyprès ou une colline, l'objet ondule ; au sol, des vagues en spirale ;
  - **Étoile** : dans le ciel, une étoile rayonnante ; ailleurs, une petite étoile se pose et les fenêtres s'allument ;
  - **Couleur** : chaque tir prend la couleur suivante d'une palette Van Gogh ; il teinte une tache de ciel qui
    s'étale, recolore la maison touchée (fenêtres allumées), ou dépose une touche au sol.
- Le ciel ranimé fait revenir les tourbillons, étoiles et lune d'origine ; plus on peint, plus l'atmosphère
  redevient la nuit bleue du tableau. Ce qui est peint reste quand on revient.
- **Fin au choix** : après 2 minutes dans le tableau, l'éclat jaune et le cadre de sortie apparaissent ;
  on part quand on veut.

## Tableau 3 — *Pandémonium* (John Martin, 1841) → rouge

Chassé du Paradis, Satan fait surgir des flammes un palais pour y réunir les démons contre Dieu. Ici, peu de
liberté : on est en enfer et il faut **s'en échapper**. Jeu linéaire, plus proche du jeu de tir (caméra à l'épaule).

- Décor : un immense **palais en gradins** (cinq étages en retrait, pilastres, corniches dorées, baies qui
  rougeoient), au milieu d'un lac de **lave** craquelée, rochers sombres, torches sur le parvis.
- On commence **au pied du palais**. On monte d'étage en étage par des **escaliers de colonnes** (une colonne
  par marche, chapiteau doré qui montre le chemin), en zigzag sur la façade.
- La **lave monte** sans cesse (elle accélère si le joueur la distance trop) : il faut être rapide. La toucher
  ramène au dernier palier atteint, et la lave redescend un peu sous lui. Pas de game over.
- **Diablotins** sur chaque terrasse et au sommet : ils foncent sur le joueur qui passe et le repoussent ;
  deux tirs de peinture les abattent.
- **Satan**, silhouette géante de dos, bras levés, lance et bouclier, comme dans le tableau : il se dresse
  derrière le palais dans un halo rouge, un peu trouble, voilé de brume. C'est le phare qui montre où aller.
- **Au sommet** : les éclairs frappent autour du toit ; deux diablotins y attendent. Le cadre de sortie n'apparaît
  qu'une fois Satan vaincu.
- **Boss de fin : Satan.** Quand les deux diablotins du sommet tombent, il se retourne, quitte le lointain et vient
  voler en arc devant le toit, jamais au-dessus du joueur (la caméra ne peut pas regarder si haut). Une **auréole
  de feu** tourne derrière sa tête : une aura divine, mais côté enfer. Ses attaques :
  - la **foudre** : un cercle rouge annonce où elle va tomber, sous le joueur ; il faut en sortir ;
  - des **boules de feu** lancées depuis sa main levée : on les esquive ou on les abat au pistolet.
  **20 tirs** le terrassent, en **trois phases** :
  1. à découvert (de 20 à 14) ;
  2. dans une **bulle de flammes** (de 14 à 7) : 6 tirs la brisent (le vent compte double), Satan est alors à
     découvert 5 s, puis la bulle se reforme ;
  3. **furieux** (de 7 à 0) : il attaque bien plus vite, trois frappes à la fois, salves de trois boules.
  Après chaque coup, les tirs ricochent un instant : mitrailler ne sert à rien. Une courte pause marque chaque phase.
  Vaincu, il retombe dans l'abîme ; l'**éclat rouge** et le cadre de sortie apparaissent.
  Le joueur a **5 vies** pendant le combat ; à zéro, le combat reprend depuis le début (pas de game over).
- **Couleurs des tableaux traversés = tirs spéciaux**, selon le sens de chaque tableau (touches 1 / 2) :
  - **Vent des sommets** (vert, Friedrich : le voyageur au-dessus de la mer de nuages, le vent des cimes) :
    il balaie les boules de feu autour de l'impact ; sur Satan, il balaie tout le feu, le fait reculer et
    retarde sa prochaine attaque ;
  - **Étoile guide** (jaune, Van Gogh : les étoiles de la nuit) : le tir file vers sa cible (Satan ou une
    boule de feu), il ne rate pas.
- Si l'on revient dans le tableau après avoir pris l'éclat, on arrive directement au sommet, sans Satan.
- Effets : particules de **braises** (elles suivent la lave) et de **fumée**, **éclairs** (lumière qui flashe).

## Entrer dans un tableau (effet *Link Click*)

E devant le cadre → l'image du tableau remplit l'écran → téléportation au point de vue du peintre →
l'image s'estompe et laisse place à la scène 3D → contrôle rendu au joueur. La sortie fait l'effet inverse.

## Pistolet à peinture

- Trouvé dans le tableau 1. Clic gauche : projectile de peinture + éclaboussure de particules à l'impact.
- Tire la **dernière couleur obtenue** ; dans *La Nuit étoilée*, modes **tourbillon / étoile / couleur** ;
  contre Satan, les couleurs des tableaux traversés (**vent des sommets**, **étoile guide**).
- La boule part un peu plus haut pour compenser sa chute : elle arrive là où vise le viseur.
- Usages : redonner vie au tableau (Van Gogh), diablotins, boules de feu et Satan (Martin).

## Personnage

Forme humaine d'un **blanc immaculé**, **très fine**, sans visage ni sexe (une silhouette des limbes),
construite et animée en code : marche, saut, respiration, bras tendu vers le pistolet.
Comme le wagon, il **prend les couleurs des tableaux** : jambes vertes (Friedrich), buste bleu et bras jaunes
(Van Gogh), mains rouges (Martin) ; la tête reste blanche.
Caméra à la 3ᵉ personne derrière l'épaule (reprise du cours), qui se rapproche quand un mur est derrière le joueur.

## HUD

- 3 pastilles de couleur dans un coin (vides, puis remplies).
- Messages contextuels : « [E] Monter », « [E] Descendre », « [E] Entrer dans le tableau », « [E] Ramasser ».

## Correspondance avec le barème

| Critère | Où |
|---|---|
| Perso + caméra | `player.ts` |
| Levier → porte | bout du couloir |
| Rail complexe | serpente entre les colonnes, monte, descente aux enfers, remontée/looping |
| Wagon designé | chariot fait en code, inspiré Gringotts, blanc limbes qui se colore |
| ≥ 2 lumières | couloir (arcades, lumière du fond) + lumières de chaque tableau |
| GLB animé | après la v1 : oiseaux/papillons du couloir, puis voyageur (T1), démons (T3) |
| Interaction ≠ levier | ramassage des couleurs, tir au pistolet, entrée dans les tableaux |
| ≥ 20 décos, 4 modèles | colonnes, arches, bancs, cadres (+ rochers, maisons, colonnes du palais…) |
| Élément au loin | la lumière au fond du couloir |
| Particules | brume du couloir, mer de nuages, braises, éclaboussures |
