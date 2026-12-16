import { hitDemon } from "../paintings/martin_demons.ts";
import { paintHit, paintSky } from "../paintings/vangogh.ts";
import { weaponHits, weaponSkyHits } from "../weapon.ts";

/*
    Impacts du pistolet à peinture sur les éléments des tableaux :
    - Van Gogh : le décor touché (ou le ciel visé) reprend vie selon le mode de tir ;
    - Martin : un démon touché trois fois est abattu.
 */

/* HOOKS */
weaponHits.set('vangogh.paint', paintHit);
weaponSkyHits.set('vangogh.sky', paintSky);
weaponHits.set('martin.demons', hitDemon);
