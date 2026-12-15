import { Color3, Color4, Vector3, Vector2 } from "@babylonjs/core";

/*
    Toutes les constantes du jeu « Les Limbes ».
    Un objet en MAJUSCULES par élément, déstructuré en haut du fichier qui l'utilise.
 */

/* DEBUG */
export const DEBUG = {
    AXES            : false, // Repère X/Y/Z à l'origine
    INSPECTOR       : false, // Inspector Babylon intégré à la page (lourd, capte les clics)
    AXES_SIZE       : 1,     // Longueur des axes du repère
    UNLOCK_ALL_STOPS: false, // Tous les arrêts du wagon débloqués dès le départ (pour tester)
    SKIP_TITLE      : false, // Pas d'écran titre au lancement (pour tester)
};

/* CONTRÔLES */
export const CONTROLS = {
    // Touches (event.code = position physique : ZQSD en AZERTY = WASD en QWERTY)
    KEYS_FORWARD     : ["KeyW", "ArrowUp"],
    KEYS_BACKWARD    : ["KeyS", "ArrowDown"],
    KEYS_LEFT        : ["KeyA", "ArrowLeft"],
    KEYS_RIGHT       : ["KeyD", "ArrowRight"],
    KEYS_JUMP        : ["Space"],
    KEYS_INTERACT    : ["KeyE"],
    // Souris
    MOUSE_SENSITIVITY: 0.002,        // Radians par pixel
    PITCH_MIN        : -Math.PI / 8, // Regard vers le haut, en radians
    PITCH_MAX        : Math.PI / 2,  // Regard vers le bas, en radians
};

/* JOUEUR */
export const PLAYER = {
    // Morphologie
    DIAMETER    : .8,  // Largeur du personnage
    HEIGHT      : 2.1, // Hauteur du personnage
    NOSE_POS    : .65, // Position du nez, en ratio de la hauteur
    // Position initiale
    INITIAL_POS : new Vector3(0, 0, 0),
    // Déplacements
    MOVE_SPEED    : 5,   // Vitesse de marche (unités / seconde)
    JUMP_SPEED    : 7.5, // Vitesse verticale au moment du saut (≈ 1,4 unité de haut)
    GRAVITY       : 20,  // Accélération vers le bas (unités / seconde²)
    MAX_FALL_SPEED: 30,  // Vitesse de chute maximale
    GROUND_STICK  : 3,   // Vitesse vers le bas appliquée au sol : le joueur colle aux pentes en descente
    KNOCKBACK_DAMPING: 5, // Amortissement d'une poussée extérieure (démon), par seconde
    MAX_DT        : .05, // Pas de temps maximal : évite de traverser un mur après un ralentissement
    // Détection du sol
    GROUND_PROBE  : .15, // Longueur du rayon qui cherche le sol sous les pieds
    CEILING_RATIO : .5,  // En montée, si on a parcouru moins que ce ratio, on s'est cogné : fin du saut
    // Chute dans le vide : retour au dernier point sûr (bien plus bas que le fond du puits)
    FALL_LIMIT_Y  : -60,
    // Caméra
    CAM_DISTANCE    : 4,   // Distance de la caméra derrière le personnage
    CAM_HEIGHT      : 2.3, // Hauteur de la caméra par rapport aux pieds du personnage
    CAM_MIN_Z       : .1,  // Plan de coupe proche de la caméra
    CAM_MIN_DISTANCE: .5,  // Distance minimale quand un mur est derrière le joueur
    CAM_WALL_MARGIN : .3,  // Marge entre la caméra et le mur
    CAM_RETURN_SPEED: 4,   // Vitesse de recul de la caméra quand le mur n'est plus là (unités / s)
    CAM_HIDE_DISTANCE: 1.2, // En dessous, le personnage devient transparent pour ne pas boucher la vue
    BODY_HIDDEN_ALPHA: .25, // Opacité du personnage quand la caméra est trop proche
};

/* COULOIR DES LIMBES */
// Le couloir suit l'axe +Z. Il est fait de modules d'arcade répétés : à chaque limite de module,
// une colonne de chaque côté ; entre deux colonnes, une arcade ouverte sur une niche lumineuse.
export const CORRIDOR = {
    // Découpage
    Z_START      : -120, // Début du couloir : loin derrière le point de réveil, perdu dans la brume
    MODULE_LENGTH: 8,    // Distance entre deux colonnes
    MODULE_COUNT : 50,   // Nombre de modules (longueur = 400)
    BACK_LIMIT_Z : -16,  // Barrière invisible derrière le point de réveil : on ne voit jamais le bout
    BARRIER_HEIGHT: 12,
    HALF_WIDTH   : 8,   // Demi-largeur de la nef (axe des colonnes)
    NICHE_DEPTH  : 2.5, // Profondeur des niches derrière les colonnes
    MAX_LIGHTS   : 8,   // Lumières par matériau (ambiante + spots + lumière du fond + lanterne + puits)
    FLOOR_THICKNESS: .5,
    // Trous dans le sol par où le rail plonge dans le puits et en ressort.
    // OPEN_EDGE : bord par lequel passe le rail ("near" = côté -Z, "far" = côté +Z), sans balustrade
    HOLES: [
        { NAME: "descent", Z_MIN: 79,  Z_MAX: 97,  X_MIN: -3.5, X_MAX: 6.8, OPEN_EDGE: "near" },
        { NAME: "ascent",  Z_MIN: 145, Z_MAX: 162, X_MIN: -.5,  X_MAX: 6,   OPEN_EDGE: "far"  },
    ],
    // Balustrade autour des trous
    RAILING_HEIGHT   : 1,
    RAILING_THICKNESS: .25,
    // Couleurs : blanc tirant sur le vert menthe, look « peinture » à couleurs plates
    COLORS: {
        FLOOR         : Color3.FromHexString("#d9e6dd"),
        STONE         : Color3.FromHexString("#e4ede7"), // Colonnes, arcs, voûte
        STONE_EMISSIVE: Color3.FromHexString("#202824"), // Un peu d'auto-éclairage : pas d'ombre trop grise
        BENCH         : Color3.FromHexString("#fbfdfb"),
        GLOW          : new Color3(1.9, 2, 1.9),      // > 1 : les niches « brûlent » avec le bloom
        SPECULAR      : new Color3(.25, .25, .25),  // Sol et pierre légèrement brillants
    },
    // Colonne : socle, fût, chapiteau
    COLUMN: {
        HEIGHT        : 7,
        RADIUS        : .45,
        TESSELLATION  : 16,
        BASE_SIZE     : 1.3,
        BASE_HEIGHT   : .5,
        CAPITAL_SIZE  : 1.2,
        CAPITAL_HEIGHT: .4,
    },
    // Arcs (arcades latérales et nervures de la voûte) : section carrée extrudée sur un demi-cercle
    ARCH_THICKNESS: .5,
    RIB_THICKNESS : .35,
    ARC_SEGMENTS  : 24,
    // Corniche au-dessus des arcades, sur laquelle repose la voûte
    CORNICE_HEIGHT: .8,
    CORNICE_WIDTH : 1.2,
    // Voûte en demi-cylindre
    VAULT_TESSELLATION: 48,
    // Panneaux du fond des niches (lumineux, ou mur blanc derrière un cadre)
    PANEL_THICKNESS: .3,
    // Banc dans les niches, un module sur EVERY
    BENCH: {
        EVERY         : 2,
        LENGTH        : 3,
        DEPTH         : .7,
        SEAT_HEIGHT   : .5,
        SEAT_THICKNESS: .12,
        LEG_WIDTH     : .25,
    },
};

/* PUITS DES ENFERS */
// Grande salle sous le sol du couloir : le rail y descend jusqu'au tableau de Martin, puis remonte.
// Plus on descend, plus l'ambiance devient sombre et rouge (voir ATMOSPHERE.HELL_*).
export const PIT = {
    Z_MIN         : 76,
    Z_MAX         : 166,
    FLOOR_Y       : -24,
    WALL_THICKNESS: .5,
    COLOR         : Color3.FromHexString("#3a1410"),
    EMISSIVE      : Color3.FromHexString("#1a0402"),
    // Fissures de lave au sol (émissives > 1 pour le bloom)
    LAVA_COLOR    : new Color3(2.4, .7, .15),
    LAVA_COUNT    : 14,
    LAVA_LENGTH   : 6,
    LAVA_WIDTH    : .35,
    LAVA_SEED     : 7,   // Graine du placement pseudo-aléatoire (toujours le même décor)
    // Lumières rouges
    LIGHT_COLOR   : Color3.FromHexString("#ff4a1c"),
    LIGHT_INTENSITY: 2.2,
    LIGHT_RANGE   : 40,
    LIGHT_POSITIONS: [new Vector3(0, -12, 104), new Vector3(0, -12, 140)],
};

/* CADRES DES TABLEAUX */
// Chaque cadre est accroché au fond d'une niche : MODULE = index du module, SIDE = -1 gauche / 1 droite.
// FLOOR_Y : niveau du sol sous le tableau (0 = couloir, PIT.FLOOR_Y = puits des enfers).
// Les proportions suivent les vrais tableaux. IMAGE : reproduction (domaine public), servie depuis public/.
export const FRAMES = {
    LIST: [
        { NAME: "friedrich", MODULE: 17, SIDE: -1, FLOOR_Y: 0,   WIDTH: 2.67, HEIGHT: 3.4, IMAGE: "/paintings/friedrich.webp" },
        { NAME: "vangogh",   MODULE: 24, SIDE: 1,  FLOOR_Y: 0,   WIDTH: 4.02, HEIGHT: 3.2, IMAGE: "/paintings/vangogh.webp" },
        { NAME: "martin",    MODULE: 30, SIDE: -1, FLOOR_Y: -24, WIDTH: 4.85, HEIGHT: 3.2, IMAGE: "/paintings/martin.webp" },
    ],
    CENTER_Y      : 3.2,  // Hauteur du centre des tableaux au-dessus du sol
    BORDER        : .22,  // Largeur de la moulure
    DEPTH         : .15,  // Épaisseur de la moulure (dépasse du mur)
    CANVAS_OFFSET : .02,  // Décalage de la toile devant le mur
    BORDER_COLOR  : Color3.FromHexString("#d8b860"), // Doré
    CANVAS_GLOW   : Color3.FromHexString("#2a2a2a"), // Légère lueur propre : la toile reste lisible hors du spot
    // Spot au-dessus de chaque tableau (vraie source de lumière)
    SPOT_OFFSET   : new Vector3(0, 2.6, -1.6), // Par rapport au centre du tableau (z négatif = vers la nef)
    SPOT_TARGET   : new Vector3(0, -.3, 0),    // Point visé, par rapport au centre du tableau
    SPOT_COLOR    : Color3.FromHexString("#ffe0b0"), // Touche chaude au bord des lumières
    SPOT_INTENSITY: 2.5,
    SPOT_ANGLE    : Math.PI / 2.5,
    SPOT_EXPONENT : 2,
    SPOT_RANGE    : 10,
};

/* ENTRÉE DANS LES TABLEAUX */
// E devant un cadre (en le regardant) → l'image grandit jusqu'à remplir l'écran → téléportation
// dans la zone → l'image s'estompe. La sortie, par le portail de la zone, fait l'inverse.
export const PAINTING_ENTER = {
    DISTANCE     : 4,      // Distance maximale entre le joueur et le mur du cadre (ou le portail)
    HEIGHT_DIFF  : 1.5,    // Différence de hauteur maximale avec le sol du cadre
    FACING_DOT   : .5,     // Il faut regarder le cadre : cos de l'angle maximal (60°)
    PRIORITY     : 1,      // Passe avant le wagon (on descend du wagon juste devant le cadre)
    EXIT_DISTANCE: 2.5,    // En sortant, le joueur réapparaît face au cadre, à cette distance
    // Durées (secondes)
    GROW_TIME    : .9,     // L'image grandit depuis le cadre jusqu'à remplir l'écran
    HOLD_TIME    : .35,    // Image plein écran, le temps de changer de zone
    FADE_TIME    : 1.4,    // L'image s'estompe sur la scène 3D
    SHOW_TIME    : .7,     // Sortie : l'image apparaît en plein écran
    SHRINK_TIME  : 1,      // Sortie : l'image rétrécit jusqu'au cadre
    FADE_ZOOM    : 1.12,   // Zoom de l'image pendant qu'elle s'estompe (on « entre » dedans)
    GROW_APPEAR  : .2,     // Part de la croissance pendant laquelle l'image apparaît sur la toile
    SHRINK_DISAPPEAR: .2,  // Part de la fin du rétrécissement pendant laquelle elle s'efface sur la toile
    PLACE_LIFT   : .05,    // Le joueur est posé un peu au-dessus du sol
};

/* ZONES (INTÉRIEUR DES TABLEAUX) */
// Chaque tableau est une zone loin du couloir. SPAWN / EXIT : positions locales à la zone (sol).
// EXIT_YAW : orientation du portail de sortie (son devant regarde vers -Z local tourné de ce yaw).
export const ZONES = {
    // Portail de sortie : un cadre doré ouvert sur le blanc des limbes
    PORTAL: {
        WIDTH       : 2.2,
        HEIGHT      : 3,
        CENTER_Y    : 1.9,  // Hauteur du centre au-dessus du sol
        BORDER      : .2,
        DEPTH       : .15,
        BACK_DEPTH  : .3,   // Épaisseur du panneau qui porte le portail
        BORDER_COLOR: Color3.FromHexString("#d8b860"),
        BACK_COLOR  : Color3.FromHexString("#e8e4da"),
        GLOW_COLOR  : new Color3(2, 2.05, 2), // Blanc limbes, au-dessus du seuil du bloom
    },
    MAX_LIGHTS: 9, // Lumières par matériau dans une zone (ambiante, soleil, éclat, torches, lumières de rue…)

    // Tableau 1 — Le Voyageur contemplant une mer de nuages : pitons rocheux au-dessus des nuages
    FRIEDRICH: {
        NAME     : "friedrich",
        OFFSET   : new Vector3(1000, 0, 0),
        SPAWN    : new Vector3(0, 0, -3),
        SPAWN_YAW: 0,
        EXIT     : new Vector3(0, 0, -9),
        EXIT_YAW : Math.PI,
        FALL_LIMIT_Y: -8,  // Chute dans la mer de nuages → retour au dernier rocher
        ATMOSPHERE: {
            FOG_COLOR        : Color3.FromHexString("#dfe3e0"), // = horizon du ciel : la brume s'y fond
            FOG_DENSITY      : .011,
            AMBIENT_SKY      : Color3.FromHexString("#f4f1ea"),
            AMBIENT_GROUND   : Color3.FromHexString("#7d8a90"),
            AMBIENT_INTENSITY: .8,
        },
        SUN_DIRECTION: new Vector3(-.3, -1, .5),
        SUN_COLOR    : Color3.FromHexString("#fff0d8"),
        SUN_INTENSITY: .7,
        // Pitons : centre (x, z), hauteur du dessus, rayon. Le premier porte l'arrivée, le dernier le voyageur.
        PEAKS: [
            { X: 0,    Z: -5,   TOP: 0,   RADIUS: 6   },
            { X: 0,    Z: 4,    TOP: .6,  RADIUS: 2   },
            { X: 3,    Z: 8.5,  TOP: 1.2, RADIUS: 1.8 },
            { X: 2,    Z: 13.5, TOP: 1.6, RADIUS: 2.2 },
            { X: -2,   Z: 17.5, TOP: 1,   RADIUS: 1.6 },
            { X: -1.5, Z: 22,   TOP: 1.9, RADIUS: 1.8 },
            { X: 1,    Z: 27.5, TOP: 2.4, RADIUS: 3.5 },
        ],
        PEAK_BOTTOM : -30,  // Les pitons plongent dans les nuages
        PEAK_FLARE  : 1.35, // Le pied d'un piton est plus large que son sommet
        WEAPON_PEAK : 3,    // Le pistolet est posé sur ce piton
        TRAVELER_PEAK: 6,   // Le voyageur se tient sur ce piton, de dos
        TRAVELER_OFFSET: new Vector3(0, 0, 1.2),  // Par rapport au centre du piton
        SHARD_OFFSET   : new Vector3(-1.4, 1.4, .5), // Éclat vert, flottant à gauche du voyageur (par rapport au piton)
        // Le voyageur, de dos : redingote vert sombre, cheveux roux au vent, canne à droite, un pied sur un rocher
        TRAVELER: {
            COAT     : Color3.FromHexString("#22351f"),
            TROUSERS : Color3.FromHexString("#1b2418"),
            SKIN     : Color3.FromHexString("#d9b48f"),
            HAIR     : Color3.FromHexString("#b8742f"),
            CANE     : Color3.FromHexString("#5a4330"),
            LEG_LENGTH : .85,
            LEG_RADIUS : .085,
            TORSO_HEIGHT: .75,
            TORSO_TOP  : .40,  // Diamètres
            TORSO_BOTTOM: .48,
            SKIRT_HEIGHT: .6,  // Pans de la redingote
            SKIRT_BOTTOM: .72,
            HEAD_SIZE  : .25,
            HAIR_TUFTS : 9,
            STEP_ROCK  : new Vector3(.22, .22, .25), // Rocher sous le pied gauche, levé
            CANE_LENGTH: 1.05,
            WIND_SPEED : 1.6,  // Rafales (radians / seconde)
            COAT_SWAY  : .07,  // Balancement des pans
            HAIR_SWAY  : .35,
            LOOK_SWAY  : .12,  // Il tourne lentement la tête
        },
        // Tutoriel : messages du HUD au bon moment (les actions [E] restent prioritaires)
        TUTORIAL: {
            MOVE_TIME : 6,        // Secondes d'affichage du message de déplacement à l'arrivée
            JUMP_ZONE : [-1, 2.5], // z (local) où l'on propose de sauter : bord du premier rocher
        },
        // Rochers « peints » : facettes, strates brun-rouge, mousse sur le dessus (comme le premier plan du tableau)
        ROCK: {
            SIDES     : 9,
            RINGS     : 7,
            JITTER    : .12,  // Irrégularité des facettes (part du rayon)
            DARK      : Color3.FromHexString("#3e3129"),
            LIGHT     : Color3.FromHexString("#7a6150"),
            MOSS      : Color3.FromHexString("#5d6b3c"),
            STRATA    : 1.3,  // Fréquence des strates (par unité de hauteur)
        },
        // Rochers et sapins du décor, au loin, qui émergent de la brume
        DECOR_ROCKS: {
            COUNT     : 16,
            VARIANTS  : 4,    // Formes différentes (instanciées)
            RING_MIN  : 22,   // Distance au centre de la zone
            RING_MAX  : 75,
            CLEAR_X   : 9,    // Couloir libre autour du parcours (|x| < CLEAR_X entre ces z)
            CLEAR_Z   : [-14, 34],
            HEIGHT_MIN: 6,    // Hauteur au-dessus des nuages
            HEIGHT_MAX: 16,
            WIDTH_MIN : 2.5,
            WIDTH_MAX : 6,
            TREE_RATE : .6,   // Part des rochers qui portent des sapins
            TREES_MAX : 4,
        },
        TREE: {
            HEIGHT : 1.6,
            RADIUS : .45,
            TRUNK  : .35,
            COLOR  : Color3.FromHexString("#2e3a2a"),
            TRUNK_COLOR: Color3.FromHexString("#3b2c22"),
        },
        // Mer de nuages : plan clair + couches de nuages qui dérivent + bouffées
        CLOUDS_Y      : -6,
        CLOUDS_SIZE   : 600,
        CLOUDS_COLOR  : Color3.FromHexString("#eef1ef"),
        CLOUDS_GLOW   : Color3.FromHexString("#9aa3a3"),
        CLOUD_LAYERS: [
            { Y: .8,  ALPHA: .9,  SPEED: new Vector2(.004, .0015), TILES: 5 },
            { Y: 2.4, ALPHA: .75, SPEED: new Vector2(.007, -.001), TILES: 7 },
            { Y: 3.6, ALPHA: .5,  SPEED: new Vector2(.011, .002),  TILES: 9 },
        ],
        CLOUD_TEXTURE : 512,
        CLOUD_BLOBS   : 70,
        CLOUD_COLOR   : Color3.FromHexString("#f6f7f4"),
        PUFF_CAPACITY : 300,
        PUFF_RATE     : 40,
        PUFF_AREA     : 60,   // Demi-côté de la zone d'émission
        PUFF_COLOR    : new Color4(1, 1, 1, .5),
        PUFF_SIZE_MIN : 6,
        PUFF_SIZE_MAX : 14,
        PUFF_LIFE_MIN : 8,
        PUFF_LIFE_MAX : 14,
        PUFF_DRIFT    : new Vector3(.6, .05, .2),
        PUFF_PREWARM_CYCLES: 80,
        PUFF_PREWARM_STEP  : 10,
        // Ciel : dégradé bleu-gris → horizon lumineux, longues traînées de nuages
        SKY: {
            DIAMETER: 900,
            TOP     : Color3.FromHexString("#7d97b3"),
            MIDDLE  : Color3.FromHexString("#b8c7d3"),
            HORIZON : Color3.FromHexString("#dfe3e0"), // = brouillard
            STREAKS : 26,
            STREAK_COLOR: "rgba(250, 248, 240, 0.45)",
            TEXTURE : 512,
        },
        // Montagnes au loin : deux chaînes en anneau, la plus lointaine plus pâle (perspective atmosphérique).
        // BUMP : un grand sommet marqué (à gauche, comme dans le tableau)
        RIDGES: [
            { DISTANCE: 170, HEIGHT_MIN: 3,  HEIGHT_MAX: 13, COLOR: Color3.FromHexString("#9dabb5"), BUMP_ANGLE: -.55, BUMP_HEIGHT: 17, BUMP_WIDTH: .16 },
            { DISTANCE: 280, HEIGHT_MIN: 8,  HEIGHT_MAX: 22, COLOR: Color3.FromHexString("#bcc6cc"), BUMP_ANGLE: .7,   BUMP_HEIGHT: 14, BUMP_WIDTH: .25 },
        ],
        RIDGE_SEGMENTS: 160,
        SEED           : 11,
    },

    // Tableau 2 — La Nuit étoilée : village bleu la nuit, église, cyprès, étoiles
    VANGOGH: {
        NAME     : "vangogh",
        OFFSET   : new Vector3(2000, 0, 0),
        SPAWN    : new Vector3(0, 0, -3),
        SPAWN_YAW: 0,
        EXIT     : new Vector3(0, 0, -9),
        EXIT_YAW : Math.PI,
        FALL_LIMIT_Y: -10,
        ATMOSPHERE: {
            FOG_COLOR        : Color3.FromHexString("#14204a"),
            FOG_DENSITY      : .018,
            AMBIENT_SKY      : Color3.FromHexString("#7d92d6"),
            AMBIENT_GROUND   : Color3.FromHexString("#1a2140"),
            AMBIENT_INTENSITY: .6,
        },
        SUN_DIRECTION: new Vector3(.5, -1, .3),   // Clair de lune
        SUN_COLOR    : Color3.FromHexString("#cfd8ff"),
        SUN_INTENSITY: .45,
        // Sol et collines
        GROUND_RADIUS : 35,
        GROUND_COLOR  : Color3.FromHexString("#24345a"),
        HILL_COUNT    : 7,
        HILL_RING     : 32,
        HILL_SIZE_MIN : 18,
        HILL_SIZE_MAX : 30,
        HILL_COLOR    : Color3.FromHexString("#2c4a8c"),
        // Maisons du village : deux rangées le long de la rue qui mène à l'église (fenêtres éteintes, à rallumer
        // au pistolet), et derrière elles des maisons aveugles (sans fenêtres côté rue)
        STREET_ROWS   : [-6, 6],   // x de chaque rangée (signe = côté de la rue)
        BACK_ROWS     : [-12, 12],
        HOUSE_Z_MIN   : 1,
        HOUSE_Z_MAX   : 16,   // La rue s'arrête avant l'église (fenêtres visibles depuis la rue)
        HOUSE_SPACING : 5,    // Entre deux maisons d'une rangée
        HOUSE_JITTER  : 1,    // Décalage aléatoire maximal (village irrégulier)
        HOUSE_GAP_RATE: .2,   // Part des emplacements laissés vides (rangées du fond seulement)
        HOUSE_SCALE_MIN: .85, // Maisons de tailles variées
        HOUSE_SCALE_MAX: 1.2,
        HOUSE_WIDTH   : 3,
        HOUSE_HEIGHT  : 2.6,
        HOUSE_DEPTH   : 3.5,
        WALL_COLOR    : Color3.FromHexString("#5b6fa8"),
        ROOF_COLOR    : Color3.FromHexString("#1c2a5e"),
        WINDOW_DARK   : Color3.FromHexString("#0b1230"),  // Fenêtre éteinte
        WINDOW_GLOW   : new Color3(1.8, 1.4, .4),         // Fenêtre rallumée
        WINDOW_FADE   : .8,   // Durée de l'allumage (s)
        WINDOW_OFFSET : .08,  // Décollement des carreaux devant le mur (au-delà du contour)
        // Une vraie lumière par paire de maisons face à face, au milieu de la rue : elle s'allume avec leurs fenêtres
        STREET_LIGHT_Y        : 2.2,
        STREET_LIGHT_COLOR    : Color3.FromHexString("#ffa733"),
        STREET_LIGHT_INTENSITY: .9,
        STREET_LIGHT_RANGE    : 7,
        // Contour sombre façon trait de pinceau
        OUTLINE_COLOR : Color3.FromHexString("#0a1233"),
        OUTLINE_WIDTH : .04,
        WINDOW_SIZE   : .6,
        ROOF_HEIGHT   : 1.6,
        ROOF_OVERHANG : 1.15, // Le toit déborde des murs
        // Église au clocher pointu, au bout de la rue
        CHURCH_POSITION: new Vector3(0, 0, 24),
        CHURCH_SIZE    : new Vector3(5, 5, 9),
        SPIRE_HEIGHT   : 9,
        TOWER_SIZE     : new Vector3(2.2, 8, 2.2), // Tour du clocher, devant la nef
        SHARD_POSITION : new Vector3(0, 1.3, 17.5),  // Éclat jaune, devant la porte de l'église
        // Cyprès sombre au premier plan : un bouquet de flammes torsadées
        CYPRESS_POSITION: new Vector3(-3.5, 0, -4.5), // En avant des maisons : il ne cache aucune fenêtre
        CYPRESS_HEIGHT  : 11,
        CYPRESS_RADIUS  : 1.3,
        CYPRESS_FLAMES  : 5,    // Nombre de flammes
        CYPRESS_SPREAD  : .7,   // Écart des flammes autour du centre
        CYPRESS_WAVES   : 7,    // Ondulations le long d'une flamme
        CYPRESS_TWIST   : .45,  // Torsion (rad par unité de hauteur)
        CYPRESS_COLOR   : Color3.FromHexString("#14301f"),
        CYPRESS_LIGHT   : Color3.FromHexString("#2f5a3a"),
        // Collines bleues au loin, en anneau
        FAR_HILLS       : { DISTANCE: 95, HEIGHT_MIN: 5, HEIGHT_MAX: 15, COLOR: Color3.FromHexString("#1d2f63") },
        FAR_HILL_SEGMENTS: 120,
        // Ciel tourbillonnant (shader)
        SKY: {
            DIAMETER  : 900,
            TOP       : Color3.FromHexString("#0b1a4d"),
            HORIZON   : Color3.FromHexString("#2b4f92"),
            STROKE    : Color3.FromHexString("#5f88cf"),
            LIGHT     : Color3.FromHexString("#cfe0ee"),
            STAR_COLOR: new Color3(2.2, 1.9, .8),
            MOON_COLOR: new Color3(2.6, 2.1, .7),
            SCALE     : 2.2,
            STRIPES   : 9,
            DRIFT     : .01,
        },
        // Tourbillons : direction du centre (par rapport à la zone, le village est vers +Z), rayon (rad),
        // torsion de base, vitesse de rotation (rad/s)
        VORTICES: [
            { DIRECTION: new Vector3(-.15, .45, 1), RADIUS: .32, STRENGTH: 6,  SPIN: .35 },
            { DIRECTION: new Vector3(.3, .35, 1),   RADIUS: .2,  STRENGTH: -4, SPIN: -.45 },
            { DIRECTION: new Vector3(-.7, .3, .8),  RADIUS: .18, STRENGTH: 3,  SPIN: .3 },
        ],
        // Étoiles tirées au hasard devant le joueur ; lune en haut à droite comme dans le tableau
        STAR_COUNT    : 11,
        STAR_AZIMUTH  : 1.3,   // Demi-angle (rad) de part et d'autre de +Z
        STAR_HEIGHT_MIN: .25,  // Hauteur de la direction (y avant normalisation)
        STAR_HEIGHT_MAX: 1.1,
        STAR_SIZE_MIN : .02,   // Rayon apparent (rad)
        STAR_SIZE_MAX : .035,
        MOON_DIRECTION: new Vector3(.8, .6, .9),
        MOON_SIZE     : .05,
        SEED         : 23,
    },

    // Tableau 3 — Pandémonium : champ de lave devant un palais à colonnade
    MARTIN: {
        NAME     : "martin",
        OFFSET   : new Vector3(3000, 0, 0),
        SPAWN    : new Vector3(0, 0, -3),
        SPAWN_YAW: 0,
        EXIT     : new Vector3(0, 0, -8.5),
        EXIT_YAW : Math.PI,
        FALL_LIMIT_Y: -.5,  // Les pieds dans la lave → retour à la dernière pierre
        ATMOSPHERE: {
            FOG_COLOR        : Color3.FromHexString("#2a0a06"),
            FOG_DENSITY      : .022,
            AMBIENT_SKY      : Color3.FromHexString("#ff7a50"),
            AMBIENT_GROUND   : Color3.FromHexString("#300806"),
            AMBIENT_INTENSITY: .45,
        },
        SUN_DIRECTION: new Vector3(0, -1, .4),
        SUN_COLOR    : Color3.FromHexString("#ff9060"),
        SUN_INTENSITY: .35,
        // Lave : plan lumineux qui pulse et coule, sous le niveau des pierres
        LAVA_Y       : -.8,
        LAVA_SIZE    : 300,
        LAVA_PULSE   : .25,   // Amplitude de la pulsation de la lumière de la lave
        LAVA_PULSE_SPEED: 1.3,
        // Chemin : plateforme d'arrivée puis pierres jusqu'à la terrasse du palais (x, z, rayon)
        STONES: [
            { X: 0,   Z: -4,   RADIUS: 5   },
            { X: 1.5, Z: 3.5,  RADIUS: 1.5 },
            { X: -1,  Z: 7.5,  RADIUS: 1.5 },
            { X: 1,   Z: 11.5, RADIUS: 1.5 },
            { X: -.5, Z: 15.5, RADIUS: 1.5 },
        ],
        STONE_DEPTH : 3,
        STONE_SIDES : 8,
        ROCK_COLOR  : Color3.FromHexString("#2a1a16"),
        // Palais : terrasse, colonnade, entablement, mur du fond, toit
        TERRACE_Z_MIN : 19,
        TERRACE_Z_MAX : 37,
        TERRACE_WIDTH : 30,
        TERRACE_DEPTH : 3,
        COLUMN_Z      : 22,
        COLUMN_COUNT  : 8,    // Nombre pair : une travée libre au centre, face au chemin
        COLUMN_SPACING: 3,
        COLUMN_RADIUS : .6,
        COLUMN_HEIGHT : 9,
        ENTABLATURE_HEIGHT: 1.2,
        BACK_WALL_Z   : 34,
        PALACE_COLOR  : Color3.FromHexString("#6e4a3a"),
        PALACE_GLOW   : Color3.FromHexString("#2a0c04"),
        SHARD_POSITION: new Vector3(0, 1.3, 28),  // Éclat rouge, sous la colonnade
        // Torches devant le palais (vraies lumières qui vacillent)
        TORCH_POSITIONS: [new Vector3(-4.5, 0, 20.5), new Vector3(4.5, 0, 20.5)],
        TORCH_HEIGHT   : 2.4,
        TORCH_POST_SIZE: .2,
        TORCH_FLAME_SIZE: .45,
        TORCH_GLOW     : new Color3(2.4, 1, .25),
        TORCH_LIGHT_COLOR: Color3.FromHexString("#ff8a3a"),
        TORCH_INTENSITY: 1.6,
        TORCH_RANGE    : 14,
        TORCH_FLICKER  : .35,
        TORCH_FLICKER_SPEED: 11,
        // Rochers dans la lave
        ROCK_COUNT    : 16,
        ROCK_RING_MIN : 9,
        ROCK_RING_MAX : 40,
        ROCK_SIZE_MIN : 1,
        ROCK_SIZE_MAX : 4,
        ROCK_CLEARANCE: 4,   // Loin du chemin
        // Braises qui montent de la lave
        EMBER_CAPACITY: 400,
        EMBER_RATE    : 60,
        EMBER_AREA    : 30,
        EMBER_COLOR   : new Color4(1, .55, .15, 1),
        EMBER_SIZE_MIN: .08,
        EMBER_SIZE_MAX: .25,
        EMBER_LIFE_MIN: 3,
        EMBER_LIFE_MAX: 6,
        EMBER_SPEED   : new Vector3(.3, 1.2, .3),
        // Lave v2 : croûte craquelée (cellules) dessinée dans un canvas ; la couche lumineuse glisse sous la croûte
        LAVA_TEXTURE   : 256,
        LAVA_CELLS     : 22,
        LAVA_TILES     : 28,      // Répétitions de la texture sur le plan
        LAVA_VEIN_WIDTH: .09,     // Largeur des veines lumineuses (part de la taille d'une cellule)
        LAVA_CRUST     : "#2a0703",
        LAVA_HOT       : "#ff4a08",
        LAVA_VEIN      : "#ffc04a",
        LAVA_FLOW      : new Vector2(.004, .012),   // Défilement de la couche lumineuse (tuiles/s)
        LAVA_CRUST_FLOW: new Vector2(-.002, .005),  // Défilement de la croûte
        // Fumée sombre qui monte lentement au loin
        SMOKE_CAPACITY: 120,
        SMOKE_RATE    : 8,
        SMOKE_AREA    : 45,
        SMOKE_COLOR   : new Color4(.13, .06, .05, .45),
        SMOKE_SIZE_MIN: 4,
        SMOKE_SIZE_MAX: 9,
        SMOKE_LIFE_MIN: 8,
        SMOKE_LIFE_MAX: 14,
        SMOKE_SPEED   : new Vector3(.3, .8, .3),
        // Éclairs : à intervalle aléatoire, un éclair zèbre le ciel, une lumière flashe et le brouillard s'éclaire
        LIGHTNING: {
            DELAY_MIN: 4,
            DELAY_MAX: 9,
            DURATION : .45,
            FLICKERS : 3,     // Clignotements pendant un éclair
            COLOR    : new Color3(2.4, 2.1, 3),
            LIGHT_COLOR: Color3.FromHexString("#d8c8ff"),
            INTENSITY: 2.2,
            FOG_FLASH: new Color3(.35, .22, .3),  // Ajouté à la couleur du brouillard pendant le flash
            DISTANCE : 120,
            HEIGHT   : 75,
            ARC      : 1.3,   // Demi-angle (rad) de part et d'autre de +Z
            SEGMENTS : 14,
            JITTER   : 7,
            RADIUS   : .45,
            BOLTS    : 3,     // Formes différentes
        },
        // Démons : ils gardent l'éclat sous la colonnade, foncent sur le joueur quand il monte sur la terrasse,
        // le repoussent au contact ; trois tirs de peinture les abattent
        DEMON: {
            COUNT      : 4,
            HITS       : 3,
            HOME_CENTER: new Vector3(0, 3.2, 18.5),  // Devant la colonnade : on peut les viser depuis le chemin
            HOME_RADIUS: 7,
            BOB        : .6,
            BOB_SPEED  : 1.3,
            AGGRO_CENTER: new Vector3(0, 1, 27),  // Centre de la terrasse
            AGGRO      : 8.5,   // Ils attaquent quand le joueur est à moins de cette distance de AGGRO_CENTER (sur la terrasse)
            SPEED      : 3.2,
            TOUCH      : 1.2,   // Distance de contact
            PUSH       : 6,     // Poussée horizontale donnée au joueur
            PUSH_UP    : 3,
            COOLDOWN   : 1.8,   // Repli après un contact (s)
            HIT_PULSE  : .2,    // Gonflement bref quand il est touché (s)
            DEATH_TIME : .7,
            FLAP_SPEED : 9,
            FLAP_ANGLE : .6,
            BODY_COLOR : Color3.FromHexString("#1c0806"),
            BODY_GLOW  : Color3.FromHexString("#6a1606"),
            WING_COLOR : Color3.FromHexString("#3a0c08"),
            SIZE       : 1.5,   // Échelle des démons
            HORN_COLOR : Color3.FromHexString("#5a463a"),
            EYE_GLOW   : new Color3(3, .7, .1),
            BURST      : 80,     // Particules quand il meurt
            BURST_COLOR: new Color4(1, .25, .05, 1),
        },
        SEED          : 31,
    },
};

/* ÉCLATS DE COULEUR */
// Ramassés avec E : un octaèdre lumineux qui flotte et tourne, avec une petite lumière
export const SHARD = {
    SIZE           : .45,
    BOB            : .15,  // Amplitude du flottement
    BOB_SPEED      : 2,
    SPIN_SPEED     : 1.2,
    GLOW           : 1.8,  // La couleur est multipliée : elle passe le seuil du bloom
    LIGHT_INTENSITY: 1.2,
    LIGHT_RANGE    : 8,
    DISTANCE       : 3,    // Distance horizontale maximale pour ramasser
    HEIGHT_DIFF    : 2.5,
    PRIORITY       : 1,
};

/* PROGRESSION DES COULEURS */
// Chaque tableau rend une couleur : PAINT = couleur du pistolet ; TARGETS = matériaux du wagon
// et des rails qui se colorent (noms donnés dans game/color_progress.ts)
export const COLORS = {
    LIST: [
        { NAME: "friedrich", PAINT: Color3.FromHexString("#4f9a3c"),
          TARGETS: [{ MATERIAL: "wagon.wood",    COLOR: Color3.FromHexString("#5c9a46") }] },
        { NAME: "vangogh",   PAINT: Color3.FromHexString("#f2c230"),
          TARGETS: [{ MATERIAL: "wagon.metal",   COLOR: Color3.FromHexString("#f2c230") },
                    { MATERIAL: "rails.sleeper", COLOR: Color3.FromHexString("#2f5bb0") }] },
        { NAME: "martin",    PAINT: Color3.FromHexString("#d0281c"),
          TARGETS: [{ MATERIAL: "rails.rail",    COLOR: Color3.FromHexString("#c8281e") }] },
    ],
    LERP_TIME: 3, // Durée de la coloration, une fois revenu dans le couloir
};

/* PISTOLET À PEINTURE */
export const WEAPON = {
    // Forme
    BODY_SIZE     : new Vector3(.14, .2, .42),
    BARREL_LENGTH : .3,
    BARREL_RADIUS : .045,
    TANK_RADIUS   : .12,
    GRIP_SIZE     : new Vector3(.1, .22, .12),
    BODY_COLOR    : Color3.FromHexString("#d8b860"),
    DEFAULT_PAINT : Color3.FromHexString("#f4f4ee"), // Avant la première couleur : blanc limbes
    PAINT_GLOW    : .4,    // Lueur de la réserve de peinture
    HAND_POSITION : new Vector3(.55, 1.15, .3),       // Dans la main du joueur (repère du joueur)
    // Posé dans le tableau 1 : flotte et tourne
    FLOAT_HEIGHT  : .9,
    PICKUP_DISTANCE: 2.5,
    PICKUP_HEIGHT_DIFF: 2.5,
    PRIORITY      : 1,
    // Tir
    FIRE_DELAY    : .22,   // Secondes entre deux tirs
    SPEED         : 32,
    GRAVITY       : 6,
    AIM_RANGE     : 80,    // Portée de visée depuis la caméra
    PROJECTILE_SIZE: .18,
    PROJECTILE_LIFE: 2.5,
    MAX_PROJECTILES: 12,
    // Éclaboussure à l'impact
    SPLASH_COUNT  : 30,
    SPLASH_CAPACITY: 400,
    SPLASH_SIZE_MIN: .08,
    SPLASH_SIZE_MAX: .22,
    SPLASH_LIFE_MIN: .3,
    SPLASH_LIFE_MAX: .7,
    SPLASH_POWER_MIN: 2,
    SPLASH_POWER_MAX: 5,
    SPLASH_GRAVITY: new Vector3(0, -9, 0),
};

/* RAILS */
// Looping : points de contrôle d'une boucle verticale qui se décale sur le côté pour ne pas se croiser
function loopPoints(centerZ:number, radius:number, xStart:number, xEnd:number, steps:number):Vector3[] {
    const points:Vector3[] = [];
    for( let i = 0; i <= steps; i++ ) {
        const angle = 2 * Math.PI * i / steps;
        points.push(new Vector3(
            xStart + (xEnd - xStart) * i / steps,
            radius * (1 - Math.cos(angle)),
            centerZ + radius * Math.sin(angle),
        ));
    }
    return points;
}
// Tracé : points de contrôle d'une spline Catmull-Rom (la courbe passe exactement par eux).
// Un point peut être un arrêt : STOP = nom, EXIT_SIDE = côté où l'on descend (-1 gauche, 1 droite).
export const RAILS = {
    TRACK: [
        { P: new Vector3(3, 0, -14) },
        { P: new Vector3(3, 0, -6) },
        { P: new Vector3(3, 0, 2),        STOP: "start",     EXIT_SIDE: -1 },
        { P: new Vector3(3, 0, 7) },
        { P: new Vector3(0, 0, 12) },
        { P: new Vector3(-4, 0, 16) },
        { P: new Vector3(-5, 0, 20),      STOP: "friedrich", EXIT_SIDE: -1 },
        // Montée sous la voûte, en serpentant
        { P: new Vector3(-5, 0, 25) },
        { P: new Vector3(-3, 1.5, 31) },
        { P: new Vector3(1, 5, 37) },
        { P: new Vector3(4, 8.5, 43) },
        { P: new Vector3(2.5, 10.5, 49) },
        { P: new Vector3(-2.5, 10.5, 55) },
        { P: new Vector3(-4, 8, 61) },
        { P: new Vector3(-2, 4, 67) },
        { P: new Vector3(3, 1, 72) },
        { P: new Vector3(5, 0, 76),       STOP: "vangogh",   EXIT_SIDE: 1 },
        // Descente aux enfers, par le trou du sol
        { P: new Vector3(5, 0, 80) },
        { P: new Vector3(3.5, -1, 86) },
        { P: new Vector3(1.5, -4.5, 92) },
        { P: new Vector3(-1, -9.5, 98) },
        { P: new Vector3(-3, -15, 104) },
        { P: new Vector3(-4.5, -20, 111) },
        { P: new Vector3(-5, -23.5, 118) },
        { P: new Vector3(-5, -24, 124),   STOP: "martin",    EXIT_SIDE: -1 },
        // Remontée vers la lumière
        { P: new Vector3(-4.5, -23.5, 130) },
        { P: new Vector3(-2, -19, 136) },
        { P: new Vector3(1, -13, 142) },
        { P: new Vector3(2.5, -7, 148) },
        { P: new Vector3(3, -2.5, 154) },
        { P: new Vector3(3, 0, 159) },
        { P: new Vector3(3, 0, 164) },
        // Looping
        ...loopPoints(170, 5, 3, -1, 8).map(P => ({ P })),
        { P: new Vector3(-1, 0, 176) },
        { P: new Vector3(0, 0, 182),      STOP: "door",      EXIT_SIDE: 1 },
        { P: new Vector3(0, 0, 187) },
    ] as { P:Vector3, STOP?:string, EXIT_SIDE?:number }[],
    POINTS_PER_SEGMENT: 16,  // Finesse de la spline entre deux points de contrôle
    // Orientation : « haut » transporté le long du rail, ramené doucement vers la verticale hors looping
    UPRIGHT_DOT       : .5,  // Au-dessus de ce cosinus avec la verticale, on corrige le roulis
    UPRIGHT_CORRECTION: .08, // Force de la correction à chaque point
    // Géométrie
    GAUGE          : 1.2,  // Écartement des rails (calé sur les roues du wagon)
    RAIL_SIZE      : .09,  // Section carrée des rails
    SLEEPER_SPACING: .6,   // Espace entre les traverses
    SLEEPER_WIDTH  : 1.7,
    SLEEPER_HEIGHT : .06,
    SLEEPER_DEPTH  : .18,
    // Piliers sous les tronçons en hauteur
    SUPPORT_SPACING : 4,
    SUPPORT_SIZE    : .18,
    SUPPORT_MIN_GAP : 1,   // Pas de pilier si le rail est à moins de cette hauteur du sol
    SUPPORT_UPRIGHT : .8,  // Pas de pilier quand le rail penche trop (looping)
    // Couleurs : blanc limbes (elles prendront les couleurs récupérées à l'étape 6)
    RAIL_COLOR     : Color3.FromHexString("#f0f4f1"),
    SLEEPER_COLOR  : Color3.FromHexString("#e8e6de"),
};

/* WAGON */
// Chariot de mine construit en code, blanc limbes. Origine = milieu des rails, au niveau du dessus des rails ; +Z = avant
export const WAGON = {
    // Caisse
    BODY_WIDTH   : .95,
    BODY_LENGTH  : 1.8,
    BODY_BOTTOM  : .3,   // Hauteur du fond de la caisse
    BODY_HEIGHT  : .85,
    THICKNESS    : .07,
    RIM_SIZE     : .09,  // Rebord métallique en haut de la caisse
    STRAP_WIDTH  : .08,  // Bandes de métal verticales
    STRAP_Z      : [-.55, 0, .55],
    // Roues à rayons (de chaque côté, à l'extérieur de la caisse)
    WHEEL_RADIUS : .38,
    WHEEL_Z      : .55,
    WHEEL_RIM    : .06,
    WHEEL_SPOKES : 6,
    WHEEL_HUB    : .1,
    AXLE_RADIUS  : .035,
    // Lanterne à l'avant
    LANTERN_POST_HEIGHT: .9,
    LANTERN_SIZE : .2,
    LANTERN_GLOW : new Color3(2.2, 2, 1.6),
    LANTERN_LIGHT_COLOR: Color3.FromHexString("#fff0d0"),
    LANTERN_INTENSITY  : .8,
    LANTERN_RANGE      : 8,
    // Couleurs : blanc limbes (bois peint et métal clair)
    WOOD_COLOR   : Color3.FromHexString("#f3f0e7"),
    METAL_COLOR  : Color3.FromHexString("#cdd6d1"),
    // Place du joueur (pieds sur le fond de la caisse)
    SEAT_Z       : -.1,
    // Zone de collision quand le joueur est à pied
    HITBOX_HEIGHT: 1.2,
    // Déplacement
    MAX_SPEED    : 7,    // Unités / seconde
    ACCELERATION : 2.5,
    DECELERATION : 2.5,  // Freinage doux avant l'arrêt
    ARRIVAL_EPSILON: .02,
    DEPART_DELAY : .6,   // Pause entre la montée du joueur et le départ
    MAX_DT       : .05,  // Pas de temps maximal (pas de saut brutal après un ralentissement)
};

/* MONTER / DESCENDRE */
export const BOARDING = {
    DISTANCE   : 3,    // Distance maximale au wagon pour monter
    HEIGHT_DIFF: 1.5,  // Différence de hauteur maximale
    EXIT_OFFSET: 1.8,  // Distance du wagon où l'on pose le joueur en descendant
    PRIORITY   : 0,    // Priorité de la touche E : passe après un cadre regardé
};

/* MUR DE BRUME */
// À pied, on ne peut pas dépasser le dernier arrêt débloqué : une brume dense et une barrière invisible
export const MIST_WALL = {
    MARGIN    : 8,    // Distance derrière l'arrêt débloqué
    MOVE_SPEED: 6,    // Vitesse à laquelle la brume avance quand un arrêt est débloqué
    HEIGHT    : 12,
    CAPACITY  : 500,
    EMIT_RATE : 80,
    DEPTH     : 4,    // Épaisseur de la nappe
    COLOR     : new Color4(1, 1, 1, .35),
    SIZE_MIN  : 3,
    SIZE_MAX  : 7,
    LIFE_MIN  : 3,
    LIFE_MAX  : 6,
    DRIFT     : new Vector3(.3, .15, .3),
    PREWARM_CYCLES: 60,
    PREWARM_STEP  : 10,
};

/* CRÉATURES DES LIMBES (modèles GLB importés et animés, voir public/models/CREDITS.md) */
// Baleines célestes qui nagent lentement sous la voûte, venues de la lumière.
// Elles suivent le joueur : elles naissent dans la brume devant lui et s'y dissolvent derrière.
export const WHALES = {
    MODEL          : "/models/corridor/whale.glb",
    COUNT          : 2,
    SIZE           : 7,    // Plus grande dimension (envergure des nageoires)
    Y              : 16,   // Sous le sommet de la voûte (19,8), au-dessus du rail (10,5) et du joueur dans le wagon
    Y_AMPLITUDE    : .8,   // Ondulation verticale
    Y_PERIOD       : 9,    // secondes
    X_AMPLITUDE    : 2,    // Sinuosité gauche / droite
    X_WAVELENGTH   : 60,   // Longueur d'onde de la sinuosité
    SPEED          : 2.2,  // Vers -Z (vers le joueur qui avance)
    RANGE          : 110,  // Elles vont de joueur + RANGE/2 à joueur - RANGE/2
    Z_MIN          : -14,  // Limites du couloir (derrière le réveil, devant la porte)
    Z_MAX          : 182,
    FADE_DISTANCE  : 10,   // Elles grandissent / rétrécissent près des limites
    ANIMATION_SPEED: .45,  // Nage lente
    MODEL_ROTATION : Vector3.Zero(), // Correction d'orientation à l'import (aucune)
    YAW_OFFSET     : Math.PI,          // Le modèle regarde vers -Z : demi-tour
    COLOR          : Color3.FromHexString("#f4fbf8"), // Blanc limbes
    GLOW           : Color3.FromHexString("#5d7a74"), // Légère lueur propre, bleutée
};
// Papillons lumineux qui voltigent devant les colonnes, le long du couloir
export const BUTTERFLIES = {
    MODEL          : "/models/corridor/butterfly.glb",
    COUNT          : 18,
    SIZE           : 1.1,  // Envergure (queue comprise)
    Z_FROM         : -8,   // Répartis entre ces deux z, en alternant les côtés
    Z_TO           : 178,
    X_INSIDE       : -1.6, // Distance par rapport à l'axe des colonnes (négatif : côté nef)
    Y_MIN          : 2,
    Y_MAX          : 4.2,
    RADIUS         : 1.3,  // Rayon de leur balade autour de leur point d'ancrage
    WANDER_SPEED   : .35,  // Vitesse de la balade
    ANIMATION_SPEED: 1.2,  // Battements d'ailes
    MODEL_ROTATION : Vector3.Zero(),
    YAW_OFFSET     : 0,
    EMISSIVE       : 1.3,  // Intensité de la lueur (10 dans le modèle : saturé en blanc sur le blanc du couloir)
    ALPHA_CUTOFF   : .03,  // Le fond noir de la texture (sans canal alpha) devient transparent sous ce seuil de luminosité
    SEED           : 7,
};

/* PORTE DE LA FIN */
// Un mur ferme le couloir juste après le dernier arrêt ; la lumière est derrière sa porte à deux battants
export const DOOR = {
    Z             : 188,
    WALL_HEIGHT   : 20,   // Jusque dans la voûte
    WALL_THICKNESS: .6,
    WALL_MARGIN   : .5,   // Le mur s'enfonce un peu dans les murs des niches
    WIDTH         : 5,    // Ouverture (deux battants)
    HEIGHT        : 7,
    LEAF_THICKNESS: .25,
    TRIM          : .3,   // Moulure dorée autour de l'ouverture
    WALL_COLOR    : Color3.FromHexString("#e9f1ec"),
    LEAF_COLOR    : Color3.FromHexString("#f6f4ec"),
    TRIM_COLOR    : Color3.FromHexString("#d8b860"),
    OPEN_ANGLE    : Math.PI * .55, // Les battants s'ouvrent vers la lumière
    OPEN_TIME     : 2.5,
    OPEN_DELAY    : .4,   // Après la fin de l'animation du levier
    MIST_Z_OPEN   : 230,  // Porte ouverte : le mur de brume recule derrière la lumière
};

/* LEVIER */
// Cliquable (souris) quand on est assez près ; il bascule puis ouvre la porte
export const LEVER = {
    POSITION     : new Vector3(4.5, 0, 185),
    YAW          : -Math.PI / 2,     // Il fait face au rail
    BASE_SIZE    : new Vector3(.7, .9, .5),
    HANDLE_LENGTH: 1,
    HANDLE_RADIUS: .06,
    KNOB_SIZE    : .22,
    ANGLE_OFF    : -Math.PI / 4,
    ANGLE_ON     : Math.PI / 4,
    PULL_TIME    : .8,
    DISTANCE     : 3.5,              // Distance maximale pour l'actionner
    FACING_DOT   : .7,               // Ou simplement tourné vers lui (caméra à la 3ᵉ personne : le viser au centre est peu pratique)
    BASE_COLOR   : Color3.FromHexString("#d9e2dc"),
    HANDLE_COLOR : Color3.FromHexString("#d8b860"),
    KNOB_GLOW    : new Color3(1.6, 1.4, .8),
    HIGHLIGHT    : Color3.FromHexString("#fff2c0"),
};

/* FIN */
// La porte franchie, le joueur avance seul vers la lumière, tout se fond dans le blanc, puis l'écran de fin
export const ENDING = {
    TRIGGER_DISTANCE: 1.2,  // Distance après la porte qui déclenche la fin
    WALK_SPEED      : 2,
    TURN_SPEED      : 2,    // Le regard se tourne vers la lumière (radians / seconde)
    FADE_TIME       : 4,    // Fondu au blanc
    SCREEN_DELAY    : .8,   // Blanc complet avant l'écran de fin
};

/* HUD */
export const HUD = {
    DOT_SIZE  : 22,   // Pastilles de couleur (pixels)
    FONT      : "Georgia, 'Times New Roman', serif",
    TEXT_COLOR: "#ffffff",
};

/* LUMIÈRE DU FOND */
// Lumière qu'on n'atteint jamais : elle reste à DISTANCE devant le joueur
export const FAR_LIGHT = {
    DISTANCE       : 70,
    HEIGHT         : 6,
    MAX_Z          : 200, // Elle s'arrête là, derrière la porte de la fin
    DIAMETER       : 7,
    COLOR          : new Color3(3, 3, 2.7), // Très au-dessus de 1 : énorme halo de bloom
    LIGHT_COLOR    : Color3.FromHexString("#fff4dc"),
    LIGHT_INTENSITY: 1.5,
    LIGHT_RANGE    : 45,
    PULSE_SPEED    : .8,  // Respiration lente de la lumière (radians / seconde)
    PULSE_AMOUNT   : .15,
};

/* PARTICULES */
export const PARTICLES = {
    TEXTURE_SIZE: 64, // Taille de la texture générée (disque flou)
    // Nappe de brume au sol : particules larges, lentes, très transparentes, autour du joueur
    GROUND_MIST: {
        CAPACITY      : 350,
        EMIT_RATE     : 30,
        BOX_MIN       : new Vector3(-10, 0, -25), // Zone d'apparition, par rapport au joueur (x centré sur la nef)
        BOX_MAX       : new Vector3(10, .6, 35),
        COLOR         : new Color4(1, 1, 1, .1),
        SIZE_MIN      : 3,
        SIZE_MAX      : 7,
        LIFE_MIN      : 8,
        LIFE_MAX      : 14,
        DIRECTION1    : new Vector3(-.2, 0, -.2),
        DIRECTION2    : new Vector3(.2, .03, .2),
        POWER_MIN     : .1,
        POWER_MAX     : .4,
        PREWARM_CYCLES: 120, // La brume est déjà là au lancement
        PREWARM_STEP  : 10,
    },
};

/* ATMOSPHÈRE DU COULOIR */
export const ATMOSPHERE = {
    // Lumière ambiante (ne compte pas comme source de lumière du décor)
    AMBIENT_SKY      : Color3.FromHexString("#f4fbf6"),
    AMBIENT_GROUND   : Color3.FromHexString("#c9d8ce"),
    AMBIENT_INTENSITY: .75,
    // Brouillard : dense et clair, il cache le bout du couloir
    FOG_COLOR  : Color3.FromHexString("#e6f1ea"),
    FOG_DENSITY: .016,
    // Descente aux enfers : en dessous du sol, l'ambiance glisse vers le sombre et le rouge
    HELL_DEPTH       : 18,  // Profondeur (sous le sol) où l'ambiance est entièrement infernale
    HELL_FOG_COLOR   : Color3.FromHexString("#2a0604"),
    HELL_FOG_DENSITY : .03,
    HELL_AMBIENT     : Color3.FromHexString("#ff6040"),
    HELL_AMBIENT_GROUND: Color3.FromHexString("#200404"),
    HELL_AMBIENT_INTENSITY: .35,
    // Post-traitement
    EXPOSURE         : 1.1,
    CONTRAST         : 1.1,
    BLOOM_THRESHOLD  : 1,   // Seuls les éléments émissifs > 1 (niches, lumière du fond) font un halo
    BLOOM_WEIGHT     : .6,  // Bloom fort : rendu « rêve »
    BLOOM_KERNEL     : 64,
    BLOOM_SCALE      : .5,
    VIGNETTE_WEIGHT  : 1.5,
    VIGNETTE_COLOR   : Color3.FromHexString("#b8c9bd"),
    // Depth of field : coûteux sur les PC de l'école, désactivable
    DOF_ENABLED      : false,
    DOF_FOCUS        : 6000, // Distance de mise au point (millimètres)
    DOF_F_STOP       : 2.8,
    DOF_FOCAL_LENGTH : 50,
};
