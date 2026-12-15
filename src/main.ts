// DEMONSTRATIONS DU COURS
//import "./courses/sample.ts";
//import "./courses/base.ts";
//import "./courses/meshes.ts";
//import "./courses/debug.ts";
//import "./courses/group.ts";
//import "./courses/materials.ts";
//import "./courses/physic.ts";
//import "./courses/collisions.ts";
//import "./courses/cursor.ts";
//import "./courses/impulse.ts";
//import "./courses/shadow.ts";

// NIVEAU WAGONS DU COURS (référence, ne pas activer en même temps que « Les Limbes »)
//import "./wagon/base.ts";
//import "./wagon/wagon.ts";
//import "./wagon/rails.ts";
//import "./wagon/door.ts";
//import "./wagon/chest.ts";

// LES LIMBES
// Socle : moteur, scène, contrôles
import "./painting/base.ts";
import "./painting/controls/refresh.ts";
import "./painting/controls/mouse.ts";
import "./painting/controls/keyboard.ts";
// Joueur (crée la caméra) puis atmosphère (s'attache à cette caméra)
import "./painting/player.ts";
import "./painting/atmosphere.ts";
// Décor
import "./painting/corridor/corridor.ts";
// Debug : obstacles de test du joueur (désactivables avec DEBUG.TEST_AREA)
import "./painting/test_area.ts";
