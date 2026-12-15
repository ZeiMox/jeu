import { lightHouseHit } from "../paintings/vangogh.ts";
import { weaponHits } from "../weapon.ts";

/*
    Impacts du pistolet à peinture sur les éléments des tableaux :
    - Van Gogh : une maison de la rue touchée rallume ses fenêtres.
 */

/* HOOKS */
weaponHits.set('vangogh.windows', lightHouseHit);
