import { Color3, Color4, Vector3 } from "@babylonjs/core";

/*
    Toutes les constantes du jeu « Les Limbes ».
    Un objet en MAJUSCULES par élément, déstructuré en haut du fichier qui l'utilise.
 */

/* DEBUG */
export const DEBUG = {
    AXES            : true,  // Repère X/Y/Z à l'origine
    INSPECTOR       : false, // Inspector Babylon intégré à la page (lourd, capte les clics)
    AXES_SIZE       : 1,     // Longueur des axes du repère
    UNLOCK_ALL_STOPS: true,  // Tous les arrêts du wagon débloqués (en attendant les couleurs, étape 6)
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
// Les proportions suivent les vrais tableaux. PLACEHOLDER : couleurs de l'image provisoire.
export const FRAMES = {
    LIST: [
        { NAME: "friedrich", MODULE: 17, SIDE: -1, FLOOR_Y: 0,   WIDTH: 2.6, HEIGHT: 3.4, PLACEHOLDER: ["#cfd9e0", "#8c9aa3", "#2f3b2f"] },
        { NAME: "vangogh",   MODULE: 24, SIDE: 1,  FLOOR_Y: 0,   WIDTH: 4,   HEIGHT: 3.2, PLACEHOLDER: ["#1d3a78", "#4a76c0", "#e8c94a"] },
        { NAME: "martin",    MODULE: 30, SIDE: -1, FLOOR_Y: -24, WIDTH: 4.8, HEIGHT: 3.2, PLACEHOLDER: ["#1a0a08", "#7a1a0c", "#ff6a1a"] },
    ],
    CENTER_Y      : 3.2,  // Hauteur du centre des tableaux au-dessus du sol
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

/* ENTRÉE DANS LES TABLEAUX */
// E devant un cadre (en le regardant) → l'image grandit jusqu'à remplir l'écran → téléportation
// dans la zone → l'image s'estompe. La sortie, par le portail de la zone, fait l'inverse.
export const PAINTING_ENTER = {
    DEFAULT_ZONE : "test", // Zone utilisée par un tableau qui n'a pas encore la sienne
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
    // Zone vide de test (remplacée tableau par tableau à l'étape 6)
    TEST: {
        NAME     : "test",
        OFFSET   : new Vector3(1000, 0, 0),
        SPAWN    : new Vector3(0, 0, -3),
        SPAWN_YAW: 0,
        EXIT     : new Vector3(0, 0, -9),
        EXIT_YAW : Math.PI,
        ATMOSPHERE: {
            FOG_COLOR        : Color3.FromHexString("#d9d4ee"),
            FOG_DENSITY      : .02,
            AMBIENT_SKY      : Color3.FromHexString("#fff4e6"),
            AMBIENT_GROUND   : Color3.FromHexString("#8a86a8"),
            AMBIENT_INTENSITY: .7,
        },
        SUN_DIRECTION : new Vector3(-.4, -1, .6),
        SUN_COLOR     : Color3.FromHexString("#fff0d8"),
        SUN_INTENSITY : .8,
        // Décor : une île flottante et quelques rochers
        PLATFORM_RADIUS: 14,
        PLATFORM_DEPTH : 2,
        PLATFORM_COLOR : Color3.FromHexString("#b9b4cc"),
        ROCK_COUNT     : 9,
        ROCK_SIZE_MIN  : .8,
        ROCK_SIZE_MAX  : 2.2,
        ROCK_RING_MIN  : 5,   // Distance au centre
        ROCK_RING_MAX  : 12,
        ROCK_COLOR     : Color3.FromHexString("#8f89a8"),
        ROCK_SEED      : 7,
        ROCK_CLEARANCE : 3,   // Espace libre autour du point d'arrivée et du portail
    },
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

/* LUMIÈRE DU FOND */
// Lumière qu'on n'atteint jamais : elle reste à DISTANCE devant le joueur
export const FAR_LIGHT = {
    DISTANCE       : 70,
    HEIGHT         : 6,
    MAX_Z          : 200, // Elle s'arrête là, derrière la porte de la fin (étape 7)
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
