import { hitBoss } from "../paintings/martin_boss.ts";
import { hitDemon } from "../paintings/martin_demons.ts";
import { paintHit, paintSky } from "../paintings/vangogh.ts";
import { weaponHits, weaponSkyHits } from "../weapon.ts";

// on définit les différents tir 
weaponHits.set('vangogh.paint', paintHit);
weaponSkyHits.set('vangogh.sky', paintSky);
weaponHits.set('martin.demons', hitDemon);
weaponHits.set('martin.boss', hitBoss);
