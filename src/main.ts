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
// Coups de pinceau sur les matériaux (avant toute création de matériau)
import "./painting/brush.ts";
import "./painting/controls/refresh.ts";
import "./painting/controls/mouse.ts";
import "./painting/controls/keyboard.ts";
// Joueur (crée la caméra) puis atmosphère (s'attache à cette caméra)
import "./painting/player.ts";
import "./painting/atmosphere.ts";
// Filtre peinture sur toute l'image (après le pipeline de l'atmosphère)
import "./painting/paint_filter.ts";
// Couloir des limbes
import "./painting/corridor/corridor.ts";
import "./painting/corridor/frames.ts";
import "./painting/corridor/far_light.ts";
import "./painting/corridor/pit.ts";
import "./painting/particles.ts";
import "./painting/mist_wall.ts";
import "./painting/corridor/whales.ts";
import "./painting/corridor/butterflies.ts";
import "./painting/door.ts";
import "./painting/lever.ts";
// Interface
import "./painting/hud.ts";
import "./painting/screens.ts";
// Rails et wagon
import "./painting/rails.ts";
import "./painting/wagon.ts";
// Fonctionnements du jeu
import "./painting/game/wagon_onRails.ts";
import "./painting/game/interactions.ts";
import "./painting/game/wagon_board.ts";
// Tableaux
import "./painting/weapon.ts";
import "./painting/game/color_progress.ts";
import "./painting/paintings/friedrich.ts";
import "./painting/paintings/vangogh.ts";
import "./painting/paintings/martin.ts";
import "./painting/game/painting_enter.ts";
import "./painting/game/weapon_hits.ts";
import "./painting/game/paint_style.ts";
// Fin
import "./painting/game/lever_controls.ts";
import "./painting/game/ending.ts";
import "./painting/game/title.ts";
