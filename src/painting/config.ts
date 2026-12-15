import { Color3, Color4, Vector3 } from "@babylonjs/core";

/*
    Toutes les constantes du jeu « Les Limbes ».
    Un objet en MAJUSCULES par élément, déstructuré en haut du fichier qui l'utilise.
 */

/* DEBUG */
export const DEBUG = {
    AXES     : true,  // Repère X/Y/Z à l'origine
    INSPECTOR: false, // Inspector Babylon intégré à la page (lourd, capte les clics)
    AXES_SIZE: 1,     // Longueur des axes du repère
};

/* CONTRÔLES */
export const CONTROLS = {
    // Touches (event.code = position physique : ZQSD en AZERTY = WASD en QWERTY)
    KEYS_FORWARD     : ["KeyW", "ArrowUp"],
    KEYS_BACKWARD    : ["KeyS", "ArrowDown"],
    KEYS_LEFT        : ["KeyA", "ArrowLeft"],
    KEYS_RIGHT       : ["KeyD", "ArrowRight"],
    KEYS_JUMP        : ["Space"],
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
    MAX_DT        : .05, // Pas de temps maximal : évite de traverser un mur après un ralentissement
    // Détection du sol
    GROUND_PROBE  : .15, // Longueur du rayon qui cherche le sol sous les pieds
    CEILING_RATIO : .5,  // En montée, si on a parcouru moins que ce ratio, on s'est cogné : fin du saut
    // Chute dans le vide : retour au dernier point sûr
    FALL_LIMIT_Y  : -20,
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
    MAX_LIGHTS   : 8,   // Lumières par matériau (ambiante + spots + lumière du fond)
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

/* CADRES DES TABLEAUX */
// Chaque cadre est accroché au fond d'une niche : MODULE = index du module, SIDE = -1 gauche / 1 droite.
// Les proportions suivent les vrais tableaux. PLACEHOLDER : couleurs de l'image provisoire.
export const FRAMES = {
    LIST: [
        { NAME: "friedrich", MODULE: 17, SIDE: -1, WIDTH: 2.6, HEIGHT: 3.4, PLACEHOLDER: ["#cfd9e0", "#8c9aa3", "#2f3b2f"] },
        { NAME: "vangogh",   MODULE: 22, SIDE: 1,  WIDTH: 4,   HEIGHT: 3.2, PLACEHOLDER: ["#1d3a78", "#4a76c0", "#e8c94a"] },
        { NAME: "martin",    MODULE: 27, SIDE: -1, WIDTH: 4.8, HEIGHT: 3.2, PLACEHOLDER: ["#1a0a08", "#7a1a0c", "#ff6a1a"] },
    ],
    CENTER_Y      : 3.2,  // Hauteur du centre des tableaux
    BORDER        : .22,  // Largeur de la moulure
    DEPTH         : .15,  // Épaisseur de la moulure (dépasse du mur)
    CANVAS_OFFSET : .02,  // Décalage de la toile devant le mur
    BORDER_COLOR  : Color3.FromHexString("#d8b860"), // Doré
    TEXTURE_SIZE  : 256,  // Taille de l'image provisoire
    // Spot au-dessus de chaque tableau (vraie source de lumière)
    SPOT_OFFSET   : new Vector3(0, 2.6, -1.6), // Par rapport au centre du tableau (z négatif = vers la nef)
    SPOT_TARGET   : new Vector3(0, -.3, 0),    // Point visé, par rapport au centre du tableau
    SPOT_COLOR    : Color3.FromHexString("#ffe0b0"), // Touche chaude au bord des lumières
    SPOT_INTENSITY: 2.5,
    SPOT_ANGLE    : Math.PI / 2.5,
    SPOT_EXPONENT : 2,
    SPOT_RANGE    : 10,
};

/* LUMIÈRE DU FOND */
// Lumière qu'on n'atteint jamais : elle reste à DISTANCE devant le joueur
export const FAR_LIGHT = {
    DISTANCE       : 70,
    HEIGHT         : 6,
    MAX_Z          : 190, // Elle s'arrête là (la porte viendra juste devant à l'étape 7)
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
