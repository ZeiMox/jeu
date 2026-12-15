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
};

/* CONTRÔLES */
export const CONTROLS = {
    // Clavier
    MOVE_SPEED       : 5,            // Vitesse de marche (unités / seconde)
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
    // Caméra
    CAM_DISTANCE: 4,   // Distance de la caméra derrière le personnage
    CAM_HEIGHT  : 2.3, // Hauteur de la caméra par rapport aux pieds du personnage
    CAM_MIN_Z   : .1,  // Plan de coupe proche de la caméra
};

/* COULOIR DES LIMBES */
export const CORRIDOR = {
    // Sol provisoire (le vrai couloir arrive à l'étape 3)
    FLOOR_WIDTH : 30,
    FLOOR_LENGTH: 200,
    FLOOR_COLOR : Color3.FromHexString("#f2f7f3"), // Blanc tirant sur le vert menthe
    FLOOR_SPECULAR: new Color3(.2, .2, .2),        // Sol légèrement brillant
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
