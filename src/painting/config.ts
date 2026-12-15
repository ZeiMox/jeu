import { Color3, Vector3 } from "@babylonjs/core";

/*
    Toutes les constantes du jeu « Les Limbes ».
    Un objet en MAJUSCULES par élément, déstructuré en haut du fichier qui l'utilise.
 */

/* DEBUG */
export const DEBUG = {
    AXES     : true,  // Repère X/Y/Z à l'origine
    INSPECTOR: false, // Inspector Babylon intégré à la page (lourd, capte les clics)
    AXES_SIZE: 1,     // Longueur des axes du repère
    TEST_AREA: true,  // Obstacles de test du joueur (bloc, pilier, rampe, marches)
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
export const CORRIDOR = {
    // Sol provisoire (le vrai couloir arrive à l'étape 3)
    FLOOR_WIDTH : 30,
    FLOOR_LENGTH: 200,
    FLOOR_COLOR : Color3.FromHexString("#f2f7f3"), // Blanc tirant sur le vert menthe
    FLOOR_SPECULAR: new Color3(.2, .2, .2),        // Sol légèrement brillant
    // Murs provisoires de chaque côté du sol (remplacés par les arcades à l'étape 3)
    WALL_HEIGHT   : 8,
    WALL_THICKNESS: .5,
};

/* ZONE DE TEST DU JOUEUR (active si DEBUG.TEST_AREA) */
export const TEST_AREA = {
    COLOR    : Color3.FromHexString("#d6e2da"),
    // Chaque obstacle : taille, position du centre, inclinaison autour de X (radians, négatif = monte vers +Z)
    OBSTACLES: [
        { NAME: "lowBlock",  SIZE: new Vector3(2, .8, 2),  POSITION: new Vector3(-4, .4, 8),     TILT: 0 },   // On peut sauter dessus
        { NAME: "highBlock", SIZE: new Vector3(2, 2.5, 2), POSITION: new Vector3(4, 1.25, 8),    TILT: 0 },   // Trop haut pour sauter
        { NAME: "ramp",      SIZE: new Vector3(3, .2, 8),  POSITION: new Vector3(0, 1.1, 16),    TILT: -.3 }, // Pente douce
        { NAME: "step1",     SIZE: new Vector3(2, .5, 2),  POSITION: new Vector3(-8, .25, 14),   TILT: 0 },   // Marches à gravir en sautant
        { NAME: "step2",     SIZE: new Vector3(2, 1.5, 2), POSITION: new Vector3(-8, .75, 16),   TILT: 0 },
        { NAME: "step3",     SIZE: new Vector3(2, 2.5, 2), POSITION: new Vector3(-8, 1.25, 18),  TILT: 0 },
    ],
};

/* ATMOSPHÈRE DU COULOIR */
export const ATMOSPHERE = {
    // Lumière ambiante (ne compte pas comme source de lumière du décor)
    AMBIENT_SKY      : Color3.FromHexString("#f4fbf6"),
    AMBIENT_GROUND   : Color3.FromHexString("#c9d8ce"),
    AMBIENT_INTENSITY: .9,
    // Brouillard : dense et clair, il cache le bout du couloir
    FOG_COLOR  : Color3.FromHexString("#e6f1ea"),
    FOG_DENSITY: .03,
    // Post-traitement
    EXPOSURE         : 1.1,
    CONTRAST         : 1.1,
    BLOOM_THRESHOLD  : .7,
    BLOOM_WEIGHT     : .8,  // Bloom fort : rendu « rêve »
    BLOOM_KERNEL     : 64,
    BLOOM_SCALE      : .5,
    VIGNETTE_WEIGHT  : 2,
    VIGNETTE_COLOR   : Color3.FromHexString("#b8c9bd"),
    // Depth of field : coûteux sur les PC de l'école, désactivable
    DOF_ENABLED      : false,
    DOF_FOCUS        : 6000, // Distance de mise au point (millimètres)
    DOF_F_STOP       : 2.8,
    DOF_FOCAL_LENGTH : 50,
};
