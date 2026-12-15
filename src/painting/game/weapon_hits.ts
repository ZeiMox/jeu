import { hitDemon } from "../paintings/martin_demons.ts";
import { lightHouseHit } from "../paintings/vangogh.ts";
import { weaponHits } from "../weapon.ts";

/*
    Impacts du pistolet à peinture sur les éléments des tableaux :
    - Van Gogh : une maison de la rue touchée rallume ses fenêtres ;
    - Martin : un démon touché trois fois est abattu.
 */

/* HOOKS */
weaponHits.set('vangogh.windows', lightHouseHit);
weaponHits.set('martin.demons', hitDemon);
