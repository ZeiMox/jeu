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
    GIVE_WEAPON     : false, // Pistolet donné en entrant dans un tableau sans l'avoir (pour tester)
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
    HEIGHT      : 2.1, // Hauteur du personnage (collisions ; la silhouette est dans PLAYER_BODY)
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

/* SILHOUETTE DU PERSONNAGE */
// Forme humaine très fine, sans visage ni sexe, d'un blanc immaculé ; articulée pour marcher et sauter.
// Hauteurs depuis les pieds ; +Z = devant. Chaque partie a son matériau, coloré par les tableaux (COLORS).
export const PLAYER_BODY = {
    // Tête : ovale lisse, sans visage
    HEAD_RADIUS   : .12,
    HEAD_STRETCH  : 1.3,  // Allongement vertical
    HEAD_Y        : 1.95,
    NECK_RADIUS   : .035,
    NECK_LENGTH   : .16,
    // Buste : s'affine de la poitrine à la taille, aplati d'avant en arrière
    CHEST_WIDTH   : .32,
    WAIST_WIDTH   : .17,
    TORSO_HEIGHT  : .52,
    TORSO_DEPTH   : .55,  // Épaisseur relative (1 : rond)
    SPINE_Y       : 1.1,  // Bas du buste (pivot du buste)
    PELVIS_SIZE   : new Vector3(.22, .17, .15),
    // Bras : longs et minces
    SHOULDER_X    : .18,
    SHOULDER_Y    : 1.6,
    UPPER_ARM     : .4,
    FOREARM       : .38,
    ARM_RADIUS    : .032,
    WRIST_RADIUS  : .02,
    HAND_SIZE     : new Vector3(.045, .11, .025),
    // Jambes
    HIP_X         : .075,
    HIP_Y         : 1.04,
    THIGH         : .5,
    SHIN          : .5,
    THIGH_RADIUS  : .055,
    ANKLE_RADIUS  : .025,
    FOOT_SIZE     : new Vector3(.07, .04, .2),
    TESSELLATION  : 12,
    // Matériau : blanc immaculé, un peu lumineux
    COLOR         : Color3.FromHexString("#fbfbf7"),
    GLOW          : .35,  // Part de la couleur ajoutée en émissif : le blanc reste éclatant même à contre-jour
    // Marche
    STRIDE        : 2.2,  // Phase du pas par unité parcourue (radians)
    LEG_SWING     : .6,   // Balancement des cuisses (radians)
    KNEE_BEND     : 1,    // Pliure maximale du genou
    ARM_SWING     : .45,  // Balancement des bras (opposé aux jambes)
    ELBOW_BEND    : .3,   // Pliure des coudes en marchant
    BOB           : .04,  // Rebond du corps à chaque pas
    LEAN          : .08,  // Inclinaison du buste en marchant
    BLEND_SPEED   : 8,    // Vitesse de passage d'une pose à l'autre (par seconde)
    // Saut
    AIR_THIGH     : -.7,  // Cuisses levées
    AIR_KNEE      : 1.2,
    AIR_ARMS      : .5,   // Bras écartés
    // Repos : respiration
    BREATH_SPEED  : 1.6,
    BREATH        : .025,
    // Pistolet : la main droite tient la crosse (décalage depuis WEAPON.HAND_POSITION)
    GRIP_OFFSET   : new Vector3(0, -.2, -.1),
};

/* COULOIR DES LIMBES */
// Le couloir suit l'axe +Z. Il est fait de modules d'arcade répétés : à chaque limite de module,
// une colonne de chaque côté ; entre deux colonnes, une arcade ouverte sur une niche lumineuse.
export const CORRIDOR = {
    // Découpage
    Z_START      : -120, // Début du couloir : loin derrière le point de réveil, perdu dans la brume
    MODULE_LENGTH: 8,    // Distance entre deux colonnes
    MODULE_COUNT : 98,   // Nombre de modules (longueur = 784) : un très long couloir, la porte au bout
    BACK_LIMIT_Z : -16,  // Barrière invisible derrière le point de réveil : on ne voit jamais le bout
    BARRIER_HEIGHT: 12,
    HALF_WIDTH   : 8,   // Demi-largeur de la nef (axe des colonnes)
    NICHE_DEPTH  : 2.5, // Profondeur des niches derrière les colonnes
    MAX_LIGHTS   : 8,   // Lumières par matériau (ambiante + spots + lumière du fond + lanterne + puits)
    FLOOR_THICKNESS: .5,
    // Trous dans le sol par où le rail plonge dans le puits et en ressort.
    // OPEN_EDGE : bord par lequel passe le rail ("near" = côté -Z, "far" = côté +Z), sans balustrade
    HOLES: [
        { NAME: "descent", Z_MIN: 287, Z_MAX: 305,  X_MIN: -3.5, X_MAX: 6.8, OPEN_EDGE: "near" },
        { NAME: "ascent",  Z_MIN: 353, Z_MAX: 370, X_MIN: -.5,  X_MAX: 6,   OPEN_EDGE: "far"  },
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
    Z_MIN         : 284,
    Z_MAX         : 374,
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
    LIGHT_POSITIONS: [new Vector3(0, -12, 312), new Vector3(0, -12, 348)],
};

/* CADRES DES TABLEAUX */
// Chaque cadre est accroché au fond d'une niche : MODULE = index du module, SIDE = -1 gauche / 1 droite.
// FLOOR_Y : niveau du sol sous le tableau (0 = couloir, PIT.FLOOR_Y = puits des enfers).
// Les proportions suivent les vrais tableaux. IMAGE : reproduction (domaine public), servie depuis public/.
export const FRAMES = {
    LIST: [
        { NAME: "friedrich", MODULE: 30, SIDE: -1, FLOOR_Y: 0,   WIDTH: 2.67, HEIGHT: 3.4, IMAGE: "/paintings/friedrich.webp" },
        { NAME: "vangogh",   MODULE: 50, SIDE: 1,  FLOOR_Y: 0,   WIDTH: 4.02, HEIGHT: 3.2, IMAGE: "/paintings/vangogh.webp" },
        { NAME: "martin",    MODULE: 56, SIDE: -1, FLOOR_Y: -24, WIDTH: 4.85, HEIGHT: 3.2, IMAGE: "/paintings/martin.webp" },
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
        // Arrivée et portail : recalculés depuis le début du sentier (friedrich.ts), ces valeurs ne servent qu'à la création
        SPAWN    : new Vector3(0, 0, 0),
        SPAWN_YAW: 0,
        EXIT     : new Vector3(0, 0, 0),
        EXIT_YAW : 0,
        FALL_LIMIT_Y: -10, // Sous le sentier, dans le nuage → retour au dernier point du sentier
        ATMOSPHERE: {
            FOG_COLOR        : Color3.FromHexString("#dfe3e0"), // = horizon du ciel : la brume s'y fond
            FOG_DENSITY      : .011, // Remplacée à chaque frame selon l'altitude (FOG_LEVELS)
            AMBIENT_SKY      : Color3.FromHexString("#f4f1ea"),
            AMBIENT_GROUND   : Color3.FromHexString("#7d8a90"),
            AMBIENT_INTENSITY: .8,
        },
        SUN_DIRECTION: new Vector3(-.3, -1, .5),
        SUN_COLOR    : Color3.FromHexString("#fff0d8"),
        SUN_INTENSITY: .7,
        // Montagne : un grand massif dont le sommet arrondi domine la mer de nuages.
        // Son rayon suit le profil d'un rocher peint (voir mountainRadius dans friedrich.ts).
        MOUNTAIN: {
            TOP_Y        : 58,   // Hauteur du plateau du sommet
            BOTTOM_Y     : -45,  // Le pied se perd sous le nuage
            RADIUS_TOP   : 6,    // Rayon du plateau du sommet
            RADIUS_BOTTOM: 34,
            SIDES        : 28,
            RINGS        : 40,
            JITTER       : .02,  // Irrégularité (part du rayon) : faible, le sentier s'appuie dessus
            STRATA       : .25,  // Strates larges (par unité de hauteur)
        },
        // Sentier en spirale autour de la montagne, du pied (dans le nuage) jusqu'au plateau du sommet.
        // La position le long du sentier est un nombre u de 0 (départ) à 1 (sommet) ; la hauteur monte avec u.
        PATH: {
            START_Y     : 0,     // Hauteur du départ (le sommet : MOUNTAIN.TOP_Y)
            TURNS       : 3.2,   // Nombre de tours autour de la montagne (≈ 430 unités de sentier)
            START_ANGLE : 0,     // Angle du départ autour de la montagne (0 = +Z, sens horaire vu du dessus)
            INNER       : -1.4,  // Bord intérieur du sentier, par rapport au flanc (enfoncé dans la montagne)
            OUTER       : 2.8,   // Bord extérieur, par rapport au flanc
            EDGE_NOISE  : .35,   // Bord extérieur irrégulier
            LIP_DROP    : .7,    // Épaisseur du bord
            UNDER_DROP  : 4,     // Le dessous rejoint le flanc, plus bas
            STEP        : .6,    // Échantillonnage du sentier (unités)
            BEFORE_START: 3,     // Le sentier commence un peu avant le départ (pour le portail)
            // Trous à franchir : position u du début, longueur (unités), pierres pour traverser (0 = un saut)
            GAPS: [
                { U: .07, LENGTH: 2.2, STONES: 0 },
                { U: .16, LENGTH: 6.5, STONES: 2 },
                { U: .27, LENGTH: 2.6, STONES: 0 },
                { U: .37, LENGTH: 9,   STONES: 3 },
                { U: .48, LENGTH: 2.6, STONES: 0 },
                { U: .59, LENGTH: 7,   STONES: 2 },
                // Pas de trou entre u ≈ .64 et .74 : le sentier y traverse la surface de la mer de nuages
                // (la caméra serait dans le blanc pendant le saut)
                { U: .76, LENGTH: 2.4, STONES: 0 },
                { U: .83, LENGTH: 6.5, STONES: 2 }, // Plus haut, le flanc est trop plat : on tomberait dans une fosse
            ],
            STONE_RADIUS: .95,
            STONE_RISE  : .3,    // Les pierres dépassent un peu du sentier (hauteur max)
            STONE_DEPTH : 7,     // Elles plongent dans le vide
            STONE_ZIGZAG: .35,   // Décalage alterné vers le flanc / vers le vide
            // Rochers sur le sentier : on les contourne (u, côté intérieur)
            BOULDERS     : [.04, .12, .22, .33, .43, .54, .65, .71, .89, .94],
            BOULDER      : { RADIUS_TOP: .75, RADIUS_BOTTOM: .95, HEIGHT: 1.6, RISE: 1.1, OFFSET: .2 }, // OFFSET : depuis le flanc
            GROUND_COLOR : Color3.FromHexString("#6e6a4c"), // Dessus du sentier : terre et mousse
            TREES        : 45,  // Sapins au bord du sentier (hors des abords des trous et des rochers)
            TREE_CLEAR   : 3.5, // Distance minimale à un trou, un rocher ou au départ
            FALL_DROP    : 4,    // Tomber plus bas que ça sous le dernier point sûr du sentier → on y revient
            PIT_DROP     : 1,    // Ou se retrouver au sol aussi bas (fond d'un trou) → on y revient aussi
            STUCK_DROP   : .4,   // Ou rester coincé en l'air plus bas que ça (entre une pierre et le flanc)…
            STUCK_MOVE   : .5,   // … sans bouger verticalement (unités / s)…
            STUCK_TIME   : .4,   // … pendant ce temps (s)
        },
        // Sommet : un rocher en avancée sur le bord du plateau, d'où l'on contemple la mer de nuages
        SUMMIT: {
            VIEW_ANGLE     : 2.6,  // Direction de la vue (angle autour de la montagne, comme PATH.START_ANGLE)
            OUTCROP_DISTANCE: 5.2, // Distance du centre au rocher en avancée
            OUTCROP_RADIUS : 1.5,
            OUTCROP_HEIGHT : .35,  // Au-dessus du plateau
            TRIGGER_RADIUS : 1.3,  // Monter sur le rocher lance le plan contemplatif
            PORTAL_ANGLE   : -1.6, // Le portail de sortie y apparaît ensuite (angle relatif à la vue)
            PORTAL_DISTANCE: 3.2,
            WEAPON_ANGLE   : .75,  // Le pistolet flotte sur le plateau, sur le côté (angle relatif à la vue)
            WEAPON_DISTANCE: 3.4,
            SHARD_OFFSET   : new Vector3(-1.3, 1.5, .4), // Éclat vert, à gauche du voyageur (repère du voyageur)
            PLAYER_BACK    : 2.4,  // Le joueur se retrouve derrière le voyageur, à cette distance
            // Zone blanche sur le rocher en avancée : indique où aller (elle disparaît après le plan)
            MARKER: {
                RADIUS   : 1.25,
                HEIGHT   : .04,   // Au-dessus du rocher
                TEXTURE  : 128,
                ALPHA_MIN: .75,   // Elle pulse doucement
                ALPHA_MAX: 1,
                PULSE    : 1.6,   // Battements (radians / s)
                COLOR    : Color3.White(),
            },
        },
        // Plan contemplatif : le joueur devient le voyageur du tableau, vu de dos
        CONTEMPLATION: {
            FADE        : .7,    // Fondu au blanc à l'entrée et à la sortie du plan (s)
            HOLD        : 7,     // Durée du plan (s)
            CAM_DISTANCE: 1.5,   // Caméra derrière le joueur (lui-même caché, derrière le voyageur)
            CAM_PITCH   : -.03,  // Inclinaison (positif : vers le bas) : un peu en contre-plongée, comme le tableau
            DRIFT_PITCH : -.04,  // La caméra se relève doucement pendant le plan
            TITLE       : "Le Voyageur contemplant une mer de nuages · Caspar David Friedrich, vers 1818",
        },
        // Brouillard selon l'altitude : très dense dans le nuage, il se lève en approchant du sommet
        FOG_LEVELS: [
            { Y: 0,  DENSITY: .085, COLOR: Color3.FromHexString("#e3e6e3") },
            { Y: 30, DENSITY: .06,  COLOR: Color3.FromHexString("#e6e8e5") },
            { Y: 38, DENSITY: .035, COLOR: Color3.FromHexString("#e8e9e6") },
            { Y: 44, DENSITY: .009, COLOR: Color3.FromHexString("#dfe3e0") },
            { Y: 58, DENSITY: .003, COLOR: Color3.FromHexString("#dfe3e0") },
        ],
        RIDGES_MIN_Y: 37,  // Les montagnes lointaines n'apparaissent qu'en sortant du nuage
        // Rafales de vent : annoncées par la mer de nuages qui s'agite, elles ralentissent et secouent la caméra
        WIND: {
            CALM_MIN    : 4.5,  // Accalmie entre deux rafales (s)
            CALM_MAX    : 7.5,
            WARNING     : 1.8,  // Annonce : les nuages s'agitent (s)
            WARNING_LEVEL: .35, // Force du vent pendant l'annonce (effets visuels seulement)
            RISE        : .4,   // Montée de la rafale (s)
            GUST_MIN    : 2.4,  // Durée de la rafale (s)
            GUST_MAX    : 3.4,
            FADE        : .9,   // Retombée (s)
            SLOWDOWN    : .55,  // Part de la vitesse de marche perdue au plus fort
            // Secousses : douces en marchant, brutales à l'arrêt
            SHAKE_WALK  : .012, // Amplitude (radians)
            SHAKE_STILL : .045,
            SHAKE_WALK_FREQ : 5,  // Fréquence (Hz)
            SHAKE_STILL_FREQ: 11,
            SHAKE_BLEND : 3,    // Passage d'une secousse à l'autre (par seconde)
            LEAN        : .03,  // La caméra penche sous le vent (roulis, radians)
            MOVING_SPEED: .8,   // Au-dessus de cette vitesse (unités / s), le joueur marche
            CALM_Y      : 56.5, // Plus de rafale à cette hauteur : le sommet est calme
            // Effets visuels
            CLOUD_PUSH  : .03,  // Vitesse ajoutée aux couches de nuages (répétitions / s)
            PUFF_PUSH   : 2.5,  // Accélération des bouffées
            STREAK_CAPACITY: 260,
            STREAK_RATE : 120,  // Traînées de vent autour du joueur, au plus fort
            STREAK_AREA : new Vector3(14, 5, 14),
            STREAK_SPEED: 22,
            STREAK_COLOR: new Color4(.6, .66, .72, .55), // Gris bleuté : visibles sur le blanc du nuage
            HINT_GUSTS  : 2,    // Les premières rafales sont expliquées dans le HUD
            HINT        : "Une rafale se lève… avancez pour garder l'équilibre",
        },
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
            MOVE_TIME : 6,     // Secondes d'affichage du message de déplacement à l'arrivée
            JUMP_AHEAD: 5,     // Distance (unités) avant le premier trou où l'on propose de sauter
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
        // Pitons et sapins qui émergent de la mer de nuages autour de la montagne
        DECOR_ROCKS: {
            COUNT     : 30,
            VARIANTS  : 4,    // Formes différentes (instanciées)
            RING_MIN  : 48,   // Distance au centre de la montagne
            RING_MAX  : 150,
            HEIGHT_MIN: 3,    // Hauteur au-dessus de la mer de nuages
            HEIGHT_MAX: 16,
            DEPTH     : 50,   // Ils plongent sous le nuage
            WIDTH_MIN : 3,
            WIDTH_MAX : 8,
            TREE_RATE : .6,   // Part des pitons qui portent des sapins
            TREES_MAX : 4,
        },
        TREE: {
            HEIGHT : 1.6,
            RADIUS : .45,
            TRUNK  : .35,
            COLOR  : Color3.FromHexString("#2e3a2a"),
            TRUNK_COLOR: Color3.FromHexString("#3b2c22"),
        },
        // Mer de nuages : nappe claire (dessus et dessous) + couches de nuages qui dérivent + bouffées.
        // Le sentier commence dessous : on monte à travers le nuage.
        CLOUDS_Y      : 39,   // Dessus de la nappe
        CLOUDS_FLOOR_Y: -12,  // Fond du nuage, sous le départ (on ne voit jamais le vide)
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
        PUFF_AREA     : new Vector3(32, 4, 32), // Demi-taille de la zone d'émission, autour du joueur
        PUFF_BELOW    : 12,   // Les bouffées restent en contrebas du joueur (sinon elles bouchent la vue)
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
        // BUMP : un grand sommet marqué ; BUMP_ANGLE est relatif à la vue du sommet (négatif : à gauche, comme dans le tableau)
        RIDGES: [
            { DISTANCE: 190, HEIGHT_MIN: 2,  HEIGHT_MAX: 12, COLOR: Color3.FromHexString("#9dabb5"), BUMP_ANGLE: -.55, BUMP_HEIGHT: 17, BUMP_WIDTH: .16 },
            { DISTANCE: 300, HEIGHT_MIN: 6,  HEIGHT_MAX: 20, COLOR: Color3.FromHexString("#bcc6cc"), BUMP_ANGLE: .7,   BUMP_HEIGHT: 14, BUMP_WIDTH: .25 },
        ],
        RIDGE_SEGMENTS: 160,
        SEED           : 11,
    },

    // Tableau 2 — La Nuit étoilée : village bleu la nuit, église, cyprès, étoiles
    VANGOGH: {
        NAME     : "vangogh",
        OFFSET   : new Vector3(2000, 0, 0),
        SPAWN    : new Vector3(1.5, 0, -9),  // Le cyprès est devant, à gauche, comme dans le tableau
        SPAWN_YAW: 0,
        EXIT     : new Vector3(0, 0, -14),
        EXIT_YAW : Math.PI,
        FALL_LIMIT_Y: -10,
        // Atmosphère du tableau vivant ; celle du tableau figé est DEAD.ATMOSPHERE (mélange selon la vie rendue)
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
        SHARD_POSITION : new Vector3(0, 1.3, -11.5), // Éclat jaune, devant le cadre de sortie
        // Cyprès sombre au premier plan : un bouquet de flammes torsadées
        CYPRESS_POSITION: new Vector3(-3.5, 0, -4.5), // En avant des maisons : il ne cache aucune fenêtre
        CYPRESS_HEIGHT  : 11,
        CYPRESS_RADIUS  : 1.3,
        CYPRESS_FLAMES  : 5,    // Nombre de flammes
        CYPRESS_SPREAD  : .7,   // Écart des flammes autour du centre
        CYPRESS_WAVES   : 7,    // Ondulations le long d'une flamme
        CYPRESS_TWIST   : .45,  // Torsion (rad par unité de hauteur)
        CYPRESS_COLOR   : Color3.FromHexString("#2f5a3a"),
        CYPRESS_SHADE_MIN: .45, // Nuances du feuillage (couleurs des sommets, en gris) : du sombre…
        CYPRESS_SHADE_MAX: 1,   // … au clair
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
        // Le tableau figé : une toile écrue, à peine esquissée. Le pistolet lui redonne vie.
        DEAD: {
            CANVAS    : Color3.FromHexString("#d8d0bb"), // Fond du ciel
            STROKE    : Color3.FromHexString("#9b9281"), // Touches au fusain
            HOUSE     : Color3.FromHexString("#d3cbb6"),
            ROOF_SHADE: .55,  // Les toits sont plus sombres que les murs
            GROUND    : Color3.FromHexString("#c9c0aa"),
            HILL      : Color3.FromHexString("#c4bca7"),
            CYPRESS   : Color3.FromHexString("#d6cdb6"),  // Assombri par les nuances du feuillage
            FAR_HILLS : Color3.FromHexString("#bdb5a2"),
            ATMOSPHERE: {
                FOG_COLOR        : Color3.FromHexString("#d6cfbb"),
                FOG_DENSITY      : .01,
                AMBIENT_SKY      : Color3.FromHexString("#fffaf0"),
                AMBIENT_GROUND   : Color3.FromHexString("#9c9584"),
                AMBIENT_INTENSITY: .95,
            },
        },
        // Couleurs du tableau vivant (intro, et objets ranimés sans couleur choisie)
        HILL_ALIVE    : Color3.FromHexString("#2c4a8c"),
        // Déroulé : le tableau vivant (le choc de la ressemblance), puis il se fige ; sortie possible après EXIT_TIME
        INTRO_HOLD    : 4.5,  // Le tableau vivant (s)
        INTRO_DRAIN   : 3,    // Il se fige (s)
        HINT_TIME     : 10,   // Durée de l'aide après le figement (s)
        EXIT_TIME     : 120,  // Temps passé dans le tableau avant de pouvoir partir (s)
        LIFE_SHOTS    : 45,   // Tirs pour que l'atmosphère redevienne entièrement celle de la nuit
        REVIVE_SPEED  : 1.2,  // Vitesse à laquelle un objet touché reprend vie (par seconde)
        // Ciel : traces laissées par les tirs
        SKY_PAINT: {
            MAX       : 40,    // Taches de couleur
            RADIUS    : .16,   // Rayon de départ (rad)
            MAX_RADIUS: .32,   // Elles s'étalent doucement jusque-là
            SPREAD    : .02,   // Vitesse d'étalement (rad / s)
            TINT      : .5,    // Part de la couleur du tir (le reste : les bleus du tableau)
            MERGE     : .12,   // Ciel plein : la nouvelle tache renforce la plus proche si elle est à moins de ça (rad)
        },
        SKY_VORTEX: { MAX: 12, RADIUS: .14, STRENGTH: 5, SPIN: .5, GROW: .6, LIFE: .55 }, // LIFE : vie rendue autour
        SKY_STAR  : { MAX: 24, SIZE_MIN: .018, SIZE_MAX: .03, GROW: 1.5, LIFE: .35 },
        // Sol : touches de couleur et vagues
        GROUND_SUBDIVISIONS: 90,
        GROUND_PAINT_RADIUS: 3.2,
        GROUND_WAVES: { MAX: 8, AMPLITUDE: .22, RADIUS: 7, WAVELENGTH: 2.4, SPEED: 1.6, SPIRAL: 2, GROW: .5 },
        // Maisons, cyprès, église : un tourbillon les fait onduler
        SWAY: { ANGLE: .07, SPEED: 1.7, BREATH: .04, GROW: .8 },
        // Étoiles collées là où l'on tire en mode Étoile (sol, murs…)
        STICKERS: { MAX: 60, SIZE: .32, GLOW: new Color3(2, 1.7, .6), TWINKLE: 3, LIFT: .15 },
        SEED         : 23,
    },

    // Tableau 3 — Pandémonium : champ de lave devant un palais à colonnade
    MARTIN: {
        NAME     : "martin",
        OFFSET   : new Vector3(3000, 0, 0),
        SPAWN    : new Vector3(9, 0, -16),   // Au pied du palais, devant le premier escalier de colonnes
        SPAWN_YAW: 0,
        EXIT     : new Vector3(0, 35, 37),  // Sur le toit du palais (dernier étage), face à l'arrivée
        EXIT_YAW : 0,
        FALL_LIMIT_Y: -20,  // Filet de sécurité ; la lave est gérée à part (retour au dernier palier)
        ATMOSPHERE: {
            FOG_COLOR        : Color3.FromHexString("#2a0a06"),
            FOG_DENSITY      : .012,
            AMBIENT_SKY      : Color3.FromHexString("#ff7a50"),
            AMBIENT_GROUND   : Color3.FromHexString("#300806"),
            AMBIENT_INTENSITY: .5,
        },
        SUN_DIRECTION: new Vector3(.3, -1, .5),
        SUN_COLOR    : Color3.FromHexString("#ff9060"),
        SUN_INTENSITY: .4,
        // Caméra rapprochée, presque à l'épaule (plus proche d'un jeu de tir)
        CAM_DISTANCE : 2.2,
        // Palais : étages en gradins, chacun en retrait du précédent ; le toit de chacun est une terrasse.
        // On monte d'une terrasse à l'autre par un escalier de colonnes dressé contre la façade de l'étage suivant,
        // en zigzag (une fois au bout droit, une fois au bout gauche). Le parvis est la terrasse 0.
        PALACE: {
            STOREY_HEIGHT : 7,
            FRONT_Z       : 4,     // Façade du premier étage
            TERRACE_DEPTH : 6,     // Retrait d'un étage sur le précédent (profondeur d'une terrasse)
            WIDTHS        : [46, 40, 34, 28, 22], // Largeur de chaque étage (il y a autant d'étages que de largeurs)
            BACK_Z        : 42,    // Arrière du palais
            BASE_Y        : -14,   // Fondations, sous la lave
            COLOR         : Color3.FromHexString("#6e4a3a"),
            GLOW          : Color3.FromHexString("#1c0703"),
            // Façades : pilastres, corniche, baies qui rougeoient de l'intérieur
            PILASTER_RADIUS : .55,
            PILASTER_SPACING: 3.4,
            PILASTER_OUT    : .3,    // Saillie devant la façade
            CORNICE_HEIGHT  : .5,
            CORNICE_OVERHANG: .5,
            CORNICE_Z_OFFSET: -2,    // Décalage de profondeur : la corniche passe devant le toit au même niveau (sinon elle scintille)
            BAY_WIDTH       : 1.5,
            BAY_HEIGHT      : 3.6,
            BAY_GLOW        : new Color3(1.6, .55, .12),
            BAY_PULSE       : .25,
            BAY_PULSE_SPEED : 1.7,
        },
        // Parvis au pied du palais (terrasse 0), au-dessus de la lave au départ
        PLAZA: { DEPTH: 24, MARGIN: 5, THICKNESS: 6 },
        // Escaliers de colonnes : une colonne par marche, chapiteau doré qui montre le chemin
        STAIR: {
            STEP       : 1,      // Hauteur d'une marche (le saut monte d'environ 1,4)
            SPACING_MIN: 2.4,    // Entre deux colonnes
            SPACING_MAX: 2.9,
            RADIUS     : .7,
            CAP_SIZE   : 1.7,    // Chapiteau carré : il facilite l'atterrissage
            CAP_HEIGHT : .3,
            INSET      : 1.5,    // Distance entre la façade et l'axe des colonnes
            END_MARGIN : 2,      // Distance entre le bout de l'étage et la première colonne
            CAP_COLOR  : Color3.FromHexString("#b8863c"),
            CAP_GLOW   : Color3.FromHexString("#5a2a06"),
        },
        // Lave qui monte : elle démarre après l'intro, monte régulièrement, rattrape le joueur s'il traîne trop.
        // La toucher ramène au dernier palier atteint et la fait redescendre un peu sous lui.
        LAVA_RISE: {
            START_Y   : -2.5,
            DELAY     : 9,     // Avant qu'elle ne commence à monter (s)
            SPEED     : .28,   // Montée (unités / s)
            CATCH_UP  : .12,   // Accélération par unité d'écart au-delà de MAX_GAP
            MAX_GAP   : 12,    // Écart toléré sous les pieds du joueur
            STOP_BELOW: 2.5,   // Elle s'arrête sous le toit du palais
            TOUCH     : .15,   // Pieds à moins de ça au-dessus de la lave : brûlé
            RESPAWN_GAP: 7,    // Après un retour, la lave repart de ça sous le palier
            WARN_GAP  : 4,     // En dessous, message d'alerte
            LIGHT_COLOR: Color3.FromHexString("#ff5a1a"),
            LIGHT_HEIGHT: 3,   // Lumière de la lave, sous le joueur
            LIGHT_INTENSITY: .8,
            LIGHT_RANGE: 12,
        },
        INTRO_TIME   : 4.5,   // Titre du tableau (s)
        BURNED_TIME  : 2.5,   // Message après un retour (s)
        SHARD_POSITION: new Vector3(3.2, 36.3, 35),  // Éclat rouge, sur le toit, près du cadre
        // Lave : plan lumineux qui pulse et coule
        LAVA_SIZE    : 400,
        LAVA_PULSE   : .25,   // Amplitude de la pulsation de la lumière de la lave
        LAVA_PULSE_SPEED: 1.3,
        ROCK_COLOR  : Color3.FromHexString("#2a1a16"),
        // Torches sur le parvis (vraies lumières qui vacillent)
        TORCH_POSITIONS: [new Vector3(-6, 0, -10), new Vector3(6, 0, -10)],
        TORCH_HEIGHT   : 2.4,
        TORCH_POST_SIZE: .2,
        TORCH_FLAME_SIZE: .45,
        TORCH_GLOW     : new Color3(2.4, 1, .25),
        TORCH_LIGHT_COLOR: Color3.FromHexString("#ff8a3a"),
        TORCH_INTENSITY: 1.6,
        TORCH_RANGE    : 14,
        TORCH_FLICKER  : .35,
        TORCH_FLICKER_SPEED: 11,
        // Rochers dans la lave, autour du palais
        ROCK_COUNT    : 24,
        ROCK_RING_MIN : 35,
        ROCK_RING_MAX : 90,
        ROCK_SIZE_MIN : 2,
        ROCK_SIZE_MAX : 7,
        // Braises qui montent de la lave, autour du joueur
        EMBER_CAPACITY: 400,
        EMBER_RATE    : 70,
        EMBER_AREA    : 25,
        EMBER_COLOR   : new Color4(1, .55, .15, 1),
        EMBER_SIZE_MIN: .08,
        EMBER_SIZE_MAX: .25,
        EMBER_LIFE_MIN: 3,
        EMBER_LIFE_MAX: 6,
        EMBER_SPEED   : new Vector3(.3, 1.6, .3),
        // Lave v2 : croûte craquelée (cellules) dessinée dans un canvas ; la couche lumineuse glisse sous la croûte
        LAVA_TEXTURE   : 256,
        LAVA_CELLS     : 22,
        LAVA_TILES     : 37,      // Répétitions de la texture sur le plan
        LAVA_VEIN_WIDTH: .09,     // Largeur des veines lumineuses (part de la taille d'une cellule)
        LAVA_CRUST     : "#2a0703",
        LAVA_HOT       : "#ff4a08",
        LAVA_VEIN      : "#ffc04a",
        LAVA_FLOW      : new Vector2(.004, .012),   // Défilement de la couche lumineuse (tuiles/s)
        LAVA_CRUST_FLOW: new Vector2(-.002, .005),  // Défilement de la croûte
        // Fumée sombre qui monte lentement de la lave
        SMOKE_CAPACITY: 120,
        SMOKE_RATE    : 8,
        SMOKE_AREA    : 60,
        SMOKE_COLOR   : new Color4(.13, .06, .05, .45),
        SMOKE_SIZE_MIN: 5,
        SMOKE_SIZE_MAX: 11,
        SMOKE_LIFE_MIN: 8,
        SMOKE_LIFE_MAX: 14,
        SMOKE_SPEED   : new Vector3(.3, .9, .3),
        // Éclairs, au sommet seulement : un éclair frappe autour du toit, une lumière flashe et le brouillard s'éclaire
        LIGHTNING: {
            DELAY_MIN: 1.5,
            DELAY_MAX: 4,
            DURATION : .45,
            FLICKERS : 3,     // Clignotements pendant un éclair
            COLOR    : new Color3(2.4, 2.1, 3),
            LIGHT_COLOR: Color3.FromHexString("#d8c8ff"),
            INTENSITY: 2.2,
            FOG_FLASH: new Color3(.35, .22, .3),  // Ajouté à la couleur du brouillard pendant le flash
            DISTANCE_MIN: 28,  // Autour du toit
            DISTANCE_MAX: 55,
            HEIGHT   : 70,
            SEGMENTS : 14,
            JITTER   : 6,
            RADIUS   : .45,
            BOLTS    : 3,     // Formes différentes
            START_BELOW: 6,   // Ils commencent quand le joueur est à moins de ça sous le toit
        },
        // Satan : silhouette géante derrière le palais, de dos, bras levés comme dans le tableau ; un phare
        // dans un halo rouge, un peu trouble, voilé de brume
        SATAN: {
            POSITION : new Vector3(0, 42, 150), // Pieds, perdus dans la brume : il domine le palais
            HEIGHT   : 100,
            COLOR    : Color3.FromHexString("#0b0303"),
            ALPHA    : .9,
            BLUR_SCALE: 1.035,  // Double un peu plus grand et transparent : contour trouble
            BLUR_ALPHA: .25,
            HALO_COLOR: new Color3(1.5, .38, .08),
            HALO_SIZE : 1.7,    // Par rapport à la hauteur
            HALO_PULSE: .12,
            HALO_TEXTURE: 256,
            MIST_COUNT: 16,     // Voiles de brume autour de lui
            MIST_SIZE_MIN: 25,
            MIST_SIZE_MAX: 50,
            MIST_COLOR: new Color3(.35, .12, .08),
            MIST_ALPHA: .35,
            MIST_DRIFT: 6,      // Amplitude de la dérive (unités)
            MIST_SPEED: .1,     // Vitesse de la dérive (rad / s)
            SWAY      : .015,   // Léger balancement (rad)
            SWAY_SPEED: .25,
        },
        // Satan, boss de fin : quand les deux diablotins du sommet sont abattus, il se retourne, quitte le lointain
        // et vient voler devant le toit (jamais au-dessus du joueur : la caméra ne peut pas regarder si haut).
        // Auréole « sainte » côté enfer. Il lance des éclairs (zone annoncée au sol) et des boules de feu
        // (à esquiver ou à abattre). 20 tirs le terrassent. Positions dans le repère du centre du toit, +Z = devant.
        BOSS: {
            NAME         : "Satan",
            HEALTH       : 20,
            SCALE        : .24,    // Taille pendant le combat, par rapport à sa taille de phare (SATAN.HEIGHT)
            ARRIVAL_TIME : 5,     // Vol du lointain jusqu'au toit (s)
            // Vol : arc devant le toit, distance et hauteur des pieds (sous le toit : le corps dépasse, la tête reste visible)
            ARC          : .85,   // Amplitude de l'arc (rad, de part et d'autre de +Z)
            ARC_SPEED    : .045,   // Lent : un tir met ~2 s à l'atteindre (l'étoile guide, elle, ne le rate pas)
            DISTANCE     : 58,
            DISTANCE_SWING: 8,
            HEIGHT       : -5,
            HEIGHT_SWING : 3,
            BOB_SPEED    : .5,
            FACE_SPEED   : 2,     // Vitesse à laquelle il se tourne vers le joueur (rad / s)
            HITBOX       : new Vector3(.5, .7, .36),  // Zone de touche : le corps (fraction de la hauteur), généreuse car il vole loin
            HITBOX_Y     : .62,
            HIT_FLASH    : .25,   // Il rougeoit un instant quand il est touché (s)
            HIT_GUARD    : .45,   // Après un coup, les tirs suivants ricochent un instant : inutile de mitrailler (s)
            HIT_COLOR    : new Color3(1.6, .35, .08),
            // Auréole : anneau de feu doré derrière la tête, rayons qui tournent
            AURA_COLOR   : new Color3(2.2, .9, .25),
            AURA_RADIUS  : .2,    // Fraction de la hauteur
            AURA_THICKNESS: .012,
            AURA_Y       : .86,
            RAYS         : 14,
            RAY_LENGTH   : .42,
            RAY_WIDTH    : .018,
            RAY_ALPHA    : .55,
            RAY_SPEED    : .15,   // Rotation des rayons (rad / s)
            EYE_GLOW     : new Color3(3, .8, .15),
            // Trois phases, selon sa vie : 1. comme au début ; 2. bouclier de flammes ; 3. furieux, il attaque plus vite
            PHASE_2      : 14,    // Vie à laquelle commence la phase 2
            PHASE_3      : 7,     // … et la phase 3
            PHASE_PAUSE  : 2,     // Pause entre deux phases (s), sans attaque ni dégât
            // Phase 2 : bulle de flammes qui arrête les tirs ; brisée, Satan est à découvert un moment, puis elle revient
            ANNOUNCE_TIME: 4,     // Durée d'affichage des annonces (s)
            HINT_TIME    : 6,     // Début du combat : durée de chacun des deux conseils (s)
            SHIELD_HITS  : 6,     // Tirs pour la briser (le vent compte double : il souffle les flammes)
            SHIELD_WIND_HITS: 2,  // Tirs que vaut un coup de vent sur la bulle
            SHIELD_DOWN  : 5,     // Durée à découvert (s)
            SHIELD_GROW  : .8,    // Durée d'apparition (s)
            SHIELD_SIZE  : new Vector3(.95, 1.1, .7),  // Taille de la bulle (fraction de la hauteur)
            SHIELD_Y     : .55,
            SHIELD_COLOR : new Color3(1.8, .5, .1),
            SHIELD_ALPHA : .2,
            // Attaques : une toutes les DELAY secondes, bien plus vite en phase 3
            FIRST_DELAY  : 2.5,
            DELAY        : 2.6,
            DELAY_ENRAGED: 1.3,
            LIGHTNING_CHANCE: .45, // Part des éclairs (le reste : boules de feu)
            // Boules de feu : lancées depuis sa main vers le joueur
            FIREBALL_SPEED : 15,
            FIREBALL_SPEED_ENRAGED: 19,
            FIREBALL_VOLLEY: 2,     // Par attaque (3 enragé)
            FIREBALL_GAP   : .5,    // Entre deux boules d'une même salve (s)
            FIREBALL_SPREAD: 1.5,   // Visée un peu au hasard autour du joueur
            FIREBALL_RADIUS: .6,
            FIREBALL_LIFE  : 8,
            FIREBALL_MAX   : 8,
            FIREBALL_COLOR : new Color3(2.2, .42, .06),
            FIREBALL_HIT   : 1.2,   // Distance de contact avec le joueur
            FIREBALL_BLAST : 2,     // Explosion au sol : rayon qui touche le joueur
            HAND         : new Vector3(.3, .95, .05), // Main levée d'où partent les boules (fraction de la hauteur)
            // Éclairs ciblés : un cercle rouge annonce la frappe sous le joueur, puis la foudre tombe
            STRIKE_WARNING: 1.4,
            STRIKE_WARNING_ENRAGED: 1.1,
            STRIKE_RADIUS : 2.6,
            STRIKE_COUNT  : 1,      // Par attaque
            STRIKE_COUNT_ENRAGED: 3, // Furieux : une sous le joueur, les autres autour de lui
            STRIKE_SPREAD : 4.5,
            STRIKE_TIME   : .35,    // Durée visible de la foudre
            STRIKE_HEIGHT : 60,
            BOLT_RADIUS   : .2,
            WARNING_COLOR : new Color3(1.6, .15, .05),
            WARNING_ALPHA : .45,
            // Joueur : vies pendant le combat ; à zéro, le combat reprend depuis le début (pas de game over)
            LIVES        : 5,
            INVULNERABLE : 1.5,     // Après un coup (s)
            PUSH         : 6,
            PUSH_UP      : 3,
            DEFEATED_TIME: 3,       // Combat perdu : pause avant de reprendre
            // Couleurs du pistolet pendant le combat, une par tableau déjà traversé, chacune avec son sens :
            // le vent des sommets de Friedrich balaie les boules de feu et fait reculer Satan ;
            // l'étoile de Van Gogh guide le tir vers sa cible
            MODES: [
                { NAME: "wind",  LABEL: "Vent des sommets", COLOR: Color3.FromHexString("#6fbf5a"), PAINTING: "friedrich" },
                { NAME: "guide", LABEL: "Étoile guide",     COLOR: Color3.FromHexString("#f2c230"), PAINTING: "vangogh", HOMING: true },
            ],
            WIND_RADIUS  : 9,       // Boules de feu balayées autour de l'impact
            WIND_STAGGER : 2,       // Satan touché par le vent : attaque suivante retardée (s)
            WIND_PUSH    : 10,      // … et il recule (unités, puis revient)
            PUSH_RETURN  : .5,      // Retour après le recul (par seconde)
            PUSH_EASE    : 2.5,     // Vitesse à laquelle il recule (par seconde)
            // Mort : il retombe dans l'abîme en s'éteignant
            DEATH_TIME   : 4.5,
            DEATH_SINK   : 40,
            BURST        : 120,
            BURST_COLOR  : new Color4(1, .45, .1, 1),
        },
        // Diablotins : sur chaque terrasse et au sommet ; ils foncent sur le joueur qui passe près d'eux,
        // le repoussent au contact ; deux tirs de peinture les abattent
        DEMON: {
            HITS       : 2,
            PER_TERRACE: 1,
            ROOF_COUNT : 2,      // Au sommet, autour du cadre
            HOVER      : 2.6,    // Hauteur au-dessus de la terrasse
            BOB        : .6,
            BOB_SPEED  : 1.3,
            AGGRO      : 9,      // Distance d'attaque depuis sa place
            LEASH      : 14,     // Il ne s'éloigne pas plus de sa place
            SPEED      : 3.4,
            TOUCH      : 1,      // Distance de contact
            PUSH       : 4,      // Poussée horizontale donnée au joueur
            PUSH_UP    : 2.5,
            COOLDOWN   : 1.8,    // Repli après un contact (s)
            HIT_PULSE  : .2,     // Gonflement bref quand il est touché (s)
            DEATH_TIME : .7,
            FLAP_SPEED : 11,
            FLAP_ANGLE : .6,
            BODY_COLOR : Color3.FromHexString("#1c0806"),
            BODY_GLOW  : Color3.FromHexString("#6a1606"),
            WING_COLOR : Color3.FromHexString("#3a0c08"),
            SIZE       : .9,     // Échelle des diablotins
            HORN_COLOR : Color3.FromHexString("#5a463a"),
            EYE_GLOW   : new Color3(3, .7, .1),
            BURST      : 60,     // Particules quand il meurt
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
// Chaque tableau rend une couleur : PAINT = couleur du pistolet ; TARGETS = matériaux du wagon,
// des rails et du personnage qui se colorent (la tête reste blanche) (noms donnés dans game/color_progress.ts)
export const COLORS = {
    LIST: [
        { NAME: "friedrich", PAINT: Color3.FromHexString("#4f9a3c"),
          TARGETS: [{ MATERIAL: "wagon.wood",    COLOR: Color3.FromHexString("#5c9a46") },
                    { MATERIAL: "player.legs",   COLOR: Color3.FromHexString("#6a9a55") }] },
        { NAME: "vangogh",   PAINT: Color3.FromHexString("#f2c230"),
          TARGETS: [{ MATERIAL: "wagon.metal",   COLOR: Color3.FromHexString("#f2c230") },
                    { MATERIAL: "rails.sleeper", COLOR: Color3.FromHexString("#2f5bb0") },
                    { MATERIAL: "player.torso",  COLOR: Color3.FromHexString("#3d62a8") },
                    { MATERIAL: "player.arms",   COLOR: Color3.FromHexString("#e2bb48") }] },
        { NAME: "martin",    PAINT: Color3.FromHexString("#d0281c"),
          TARGETS: [{ MATERIAL: "rails.rail",    COLOR: Color3.FromHexString("#c8281e") },
                    { MATERIAL: "player.hands",  COLOR: Color3.FromHexString("#b8322a") }] },
    ],
    LERP_TIME: 3, // Durée de la coloration, une fois revenu dans le couloir
};

/* PISTOLET À PEINTURE */
// Un mode de tir, proposé par un tableau : nom (lu par les impacts), étiquette du HUD, couleur, tête chercheuse
export type WeaponMode = { NAME:string, LABEL:string, COLOR:Color3 | null, HOMING?:boolean };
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
    // Modes de tir de La Nuit étoilée : touches 1 / 2 / 3 (selon leur rang) ou molette.
    // COLOR null : le tir prend la couleur suivante de la palette ; HOMING : le tir file vers la cible la plus proche
    MODES: [
        { NAME: "swirl", LABEL: "Tourbillon", COLOR: Color3.FromHexString("#a9c8ff") as Color3 | null },
        { NAME: "star",  LABEL: "Étoile",     COLOR: new Color3(1, .88, .4) as Color3 | null },
        { NAME: "color", LABEL: "Couleur",    COLOR: null as Color3 | null },
    ] as WeaponMode[],
    PALETTE: ["#1f3c8f", "#f2c62e", "#5b8fd6", "#efe6c4", "#2c6b63", "#e58a2b", "#7ab3e8"].map(hex => Color3.FromHexString(hex)),
    SKY_SHOT_TIME : .6,    // Tir dans le vide : la boule file droit, puis « touche » le ciel après ce délai (s)
    // Tirs à tête chercheuse : cône de recherche autour de leur direction (rad), virage maximal (rad / s), portée
    HOMING_CONE   : .7,
    HOMING_TURN   : 4,
    HOMING_RANGE  : 90,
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
        // Longue nef : le rail serpente entre les colonnes, passe sur un petit pont, et mène au premier tableau
        { P: new Vector3(3, 0, 8) },
        { P: new Vector3(1.5, 0, 16) },
        { P: new Vector3(-2, 0, 24) },
        { P: new Vector3(-4, 0, 32) },
        { P: new Vector3(-4, 0, 40) },
        { P: new Vector3(-1, 0, 48) },
        { P: new Vector3(3, .5, 55) },
        { P: new Vector3(5, 2, 61) },
        { P: new Vector3(5, 3, 67) },
        { P: new Vector3(4, 2, 73) },
        { P: new Vector3(2, .5, 79) },
        { P: new Vector3(-1, 0, 86) },
        { P: new Vector3(-4, 0, 94) },
        { P: new Vector3(-4.5, 0, 102) },
        { P: new Vector3(-3, 0, 110) },
        { P: new Vector3(-4.5, 0, 117) },
        { P: new Vector3(-5, 0, 124),     STOP: "friedrich", EXIT_SIDE: -1 },
        // Montée sous la voûte, longue course en hauteur au-dessus des arcades, puis redescente
        { P: new Vector3(-5, 0, 129) },
        { P: new Vector3(-3, 1.5, 135) },
        { P: new Vector3(1, 5, 141) },
        { P: new Vector3(4, 8.5, 147) },
        { P: new Vector3(2.5, 10.5, 153) },
        { P: new Vector3(-2.5, 10.5, 159) },
        { P: new Vector3(-4.5, 10, 166) },
        { P: new Vector3(-4, 9, 174) },
        { P: new Vector3(-1, 8.5, 182) },
        { P: new Vector3(3, 9, 190) },
        { P: new Vector3(4.5, 10, 198) },
        { P: new Vector3(4, 10.5, 206) },
        { P: new Vector3(1, 9.5, 214) },
        { P: new Vector3(-3, 7.5, 222) },
        { P: new Vector3(-4.5, 7, 230) },
        { P: new Vector3(-3, 8.5, 238) },
        { P: new Vector3(0, 10, 246) },
        { P: new Vector3(3, 10.5, 253) },
        { P: new Vector3(3.5, 9.5, 259) },
        { P: new Vector3(0, 8, 265) },
        { P: new Vector3(-2, 4, 271) },
        { P: new Vector3(3, 1, 280) },
        { P: new Vector3(5, 0, 284),      STOP: "vangogh",   EXIT_SIDE: 1 },
        // Descente aux enfers, par le trou du sol
        { P: new Vector3(5, 0, 288) },
        { P: new Vector3(3.5, -1, 294) },
        { P: new Vector3(1.5, -4.5, 300) },
        { P: new Vector3(-1, -9.5, 306) },
        { P: new Vector3(-3, -15, 312) },
        { P: new Vector3(-4.5, -20, 319) },
        { P: new Vector3(-5, -23.5, 326) },
        { P: new Vector3(-5, -24, 332),   STOP: "martin",    EXIT_SIDE: -1 },
        // Remontée vers la lumière
        { P: new Vector3(-4.5, -23.5, 338) },
        { P: new Vector3(-2, -19, 344) },
        { P: new Vector3(1, -13, 350) },
        { P: new Vector3(2.5, -7, 356) },
        { P: new Vector3(3, -2.5, 362) },
        { P: new Vector3(3, 0, 367) },
        { P: new Vector3(3, 0, 372) },
        // Looping
        ...loopPoints(378, 5, 3, -1, 8).map(P => ({ P })),
        { P: new Vector3(-1, 0, 384) },
        // Dernière longue nef : un dernier pont, puis tout droit vers la lumière qui grandit
        { P: new Vector3(0, 0, 392) },
        { P: new Vector3(2.5, 0, 402) },
        { P: new Vector3(3.5, 0, 414) },
        { P: new Vector3(2, 0, 426) },
        { P: new Vector3(-1, 1.5, 438) },
        { P: new Vector3(-3, 4, 450) },
        { P: new Vector3(-3, 4.5, 462) },
        { P: new Vector3(-1, 2, 474) },
        { P: new Vector3(1.5, 0, 486) },
        { P: new Vector3(2, 0, 498) },
        { P: new Vector3(1, 0, 512) },
        { P: new Vector3(0, 0, 526) },
        { P: new Vector3(0, 0, 540) },
        { P: new Vector3(0, 0, 548) },
        { P: new Vector3(0, 0, 554),      STOP: "door",      EXIT_SIDE: 1 },
        { P: new Vector3(0, 0, 559) },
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
    // Couleurs : blanc limbes (elles prennent les couleurs récupérées dans les tableaux)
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
    MAX_SPEED    : 8,    // Unités / seconde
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
// À pied, on ne s'éloigne pas du wagon : une brume dense et une barrière invisible, un peu après son arrêt
export const MIST_WALL = {
    MARGIN    : 40,   // Distance derrière l'arrêt du wagon (bien avant le tableau suivant)
    MOVE_SPEED: 12,   // Vitesse à laquelle la brume recule quand le wagon part (plus vite que lui)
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
    Z_MAX          : 554,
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
    COUNT          : 40,
    SIZE           : 1.1,  // Envergure (queue comprise)
    Z_FROM         : -8,   // Répartis entre ces deux z, en alternant les côtés
    Z_TO           : 550,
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
    Z             : 560,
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
    MIST_Z_OPEN   : 602,  // Porte ouverte : le mur de brume recule derrière la lumière
};

/* LEVIER */
// Cliquable (souris) quand on est assez près ; il bascule puis ouvre la porte
export const LEVER = {
    POSITION     : new Vector3(4.5, 0, 557),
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
    MAX_Z          : 572, // Elle s'arrête là, derrière la porte de la fin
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
    VIEW_DISTANCE: 180,  // Au-delà, le brouillard a tout effacé : on ne dessine plus (perf)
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

/* RENDU PEINTURE */
// Post-traitement sur toute l'image, dans les tableaux seulement (pas dans les limbes) : filtre de Kuwahara (la couleur se regroupe en touches plates),
// touches un peu tordues par un bruit, grain et trame de toile
export const PAINT_FILTER = {
    ENABLED   : true,  // Désactivable si les PC de l'école peinent
    RADIUS    : 4,     // Rayon du filtre en échantillons (coût : (2R+1)² lectures par pixel)
    STEP      : 1.3,   // Écart entre deux échantillons, en pixels pour un écran de 1080 de haut (taille des touches)
    REFERENCE_HEIGHT: 1080,
    DISTORT   : 2,     // Déformation des touches (pixels)
    FLOW_SCALE: 14,    // Taille des déformations (pixels)
    GRAIN     : .035,   // Grain de la toile (variation de luminosité)
    GRAIN_SCALE: 1.6,  // Taille d'un grain (pixels)
    WEAVE     : .01,   // Trame de la toile
    WEAVE_SCALE: 3,    // Pas de la trame (pixels)
    STRENGTH  : .75,   // Mélange avec l'image d'origine (0 à 1)
};
// Texture de coups de pinceau, générée en code, projetée sur les matériaux éclairés qui n'ont pas de texture
// (dans les tableaux seulement : force nulle dans les limbes)
export const BRUSH = {
    ENABLED   : true,
    SIZE      : 512,   // Côté de la texture (pixels), répétable
    BASE      : 236,   // Valeur du fond (0-255)
    DABS      : 1500,  // Nombre de coups de pinceau
    LENGTH_MIN: 18,    // Longueur d'un coup (pixels)
    LENGTH_MAX: 70,
    WIDTH_MIN : 5,
    WIDTH_MAX : 15,
    VALUE_MIN : 185,   // Valeur d'un coup (0-255) : plus sombre ou plus clair que le fond
    VALUE_MAX : 255,
    ALPHA_MIN : .3,
    ALPHA_MAX : .7,
    ANGLE     : .5,    // Direction dominante des coups (rad)
    ANGLE_SPREAD: .45, // Écart autour de la direction dominante (rad)
    LEVEL     : 1.1,   // Compense l'assombrissement moyen de la texture
    WORLD_SIZE: 3,  
    STRENGTH  : .5,    // Part des coups de pinceau dans la couleur (0 : couleur plate), dans les tableaux   // Taille d'une répétition de la texture dans le monde (unités)
    SEED      : 7,
};
