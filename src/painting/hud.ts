import { type Color3 } from "@babylonjs/core";
import { COLORS, HUD } from "./config.ts";
import { hooksRenderLoop } from "./controls/refresh.ts";

/*
    Affichage tête haute, en HTML par-dessus la scène :
    - les pastilles des couleurs récupérées, en haut à gauche (vides, puis remplies) ;
    - le message de l'action possible, en bas au centre (« [E] Monter », « [Clic] Actionner le levier »…) ;
    - un petit viseur au centre quand on tient le pistolet.
    Les modules proposent leur message par les hooks hudMessages ; le premier non nul s'affiche.
 */

/* VARIABLES */
// Configurations
const { DOT_SIZE, FONT, TEXT_COLOR } = HUD;
// Messages proposés, clé 'element.action' ; null = rien à dire
export const hudMessages:Map<string, () => string | null> = new Map();
// Dernier message affiché (le DOM n'est touché que s'il change)
let shownMessage:string | null = null;
let crosshairWanted = false;

/* ÉLÉMENTS */
// Calque qui couvre l'écran sans capter la souris
const layer = document.createElement("div");
layer.id = "hud";
Object.assign(layer.style, {
    position     : "fixed",
    inset        : "0",
    pointerEvents: "none",
    fontFamily   : FONT,
    color        : TEXT_COLOR,
    textShadow   : "0 0 6px rgba(0, 0, 0, .55)",
    display      : "none",
});
document.body.appendChild(layer);
// Pastilles : une par tableau, contour blanc, remplies à la récupération
const dotsBox = document.createElement("div");
Object.assign(dotsBox.style, { position:"absolute", top:"18px", left:"18px", display:"flex", gap:"10px" });
const dots = COLORS.LIST.map(() => {
    const dot = document.createElement("div");
    Object.assign(dot.style, {
        width       : `${DOT_SIZE}px`,
        height      : `${DOT_SIZE}px`,
        borderRadius: "50%",
        border      : `2px solid ${TEXT_COLOR}`,
        boxShadow   : "0 0 6px rgba(0, 0, 0, .4)",
        transition  : "background-color 1s",
    });
    dotsBox.appendChild(dot);
    return dot;
});
layer.appendChild(dotsBox);
// Message d'action
const message = document.createElement("div");
Object.assign(message.style, {
    position : "absolute",
    bottom   : "12%",
    width    : "100%",
    textAlign: "center",
    fontSize : "22px",
    letterSpacing: ".04em",
});
layer.appendChild(message);
// Viseur
const crosshair = document.createElement("div");
Object.assign(crosshair.style, {
    position    : "absolute",
    left        : "50%",
    top         : "50%",
    width       : "6px",
    height      : "6px",
    margin      : "-3px 0 0 -3px",
    borderRadius: "50%",
    background  : TEXT_COLOR,
    boxShadow   : "0 0 4px rgba(0, 0, 0, .6)",
    display     : "none",
});
layer.appendChild(crosshair);

// Modes de tir du pistolet, en bas à droite (seulement dans les tableaux qui les proposent)
const modesBox = document.createElement("div");
Object.assign(modesBox.style, {
    position: "absolute", right:"18px", bottom:"18px", display:"none", gap:"8px", fontSize:"16px",
});
layer.appendChild(modesBox);

// Combat : nom et barre de vie du boss en haut au centre, vies du joueur dessous
const bossBox = document.createElement("div");
Object.assign(bossBox.style, {
    position:"absolute", top:"18px", left:"50%", width:"min(460px, 60%)", transform:"translateX(-50%)",
    display:"none", textAlign:"center", fontSize:"18px", letterSpacing:".12em",
});
const bossName = document.createElement("div");
const bossTrack = document.createElement("div");
Object.assign(bossTrack.style, {
    height:"10px", marginTop:"6px", borderRadius:"5px", overflow:"hidden",
    border:`1px solid ${TEXT_COLOR}`, background:"rgba(0, 0, 0, .45)", boxShadow:"0 0 8px rgba(0, 0, 0, .6)",
});
const bossFill = document.createElement("div");
Object.assign(bossFill.style, {
    height:"100%", width:"100%", background:"linear-gradient(90deg, #6e0b05, #ff5a1a, #ffd27a)", transition:"width .25s",
});
bossTrack.appendChild(bossFill);
// Bouclier : fine barre dorée sous la vie
const shieldTrack = document.createElement("div");
Object.assign(shieldTrack.style, {
    height:"4px", marginTop:"3px", borderRadius:"2px", overflow:"hidden", display:"none", background:"rgba(0, 0, 0, .45)",
});
const shieldFill = document.createElement("div");
Object.assign(shieldFill.style, { height:"100%", width:"100%", background:"#ffc65a", boxShadow:"0 0 6px #ff8a2a", transition:"width .2s" });
shieldTrack.appendChild(shieldFill);
const livesRow = document.createElement("div");
Object.assign(livesRow.style, { marginTop:"8px", fontSize:"15px", letterSpacing:".2em" });
bossBox.append(bossName, bossTrack, shieldTrack, livesRow);
layer.appendChild(bossBox);

/* CONTRÔLES */
// Combat contre un boss : son nom, sa vie (0 à 1), son bouclier (0 à 1, null : aucun), les vies du joueur ; null pour cacher
export type HudBoss = { name:string, health:number, shield:number | null, lives:number, maxLives:number };
export function setBossBar(boss:HudBoss | null):void {
    bossBox.style.display = boss ? "block" : "none";
    if( !boss ) return;
    bossName.textContent = boss.name;
    bossFill.style.width = `${Math.max(boss.health, 0) * 100}%`;
    shieldTrack.style.display = boss.shield === null ? "none" : "block";
    shieldFill.style.width = `${Math.max(boss.shield ?? 0, 0) * 100}%`;
    livesRow.textContent = "✦".repeat(boss.lives) + "✧".repeat(Math.max(boss.maxLives - boss.lives, 0));
}
// Modes de tir : liste (touche, nom, couleur de la pastille) et mode choisi ; null pour cacher
export type HudShotMode = { key:string, label:string, color:Color3 };
export function setShotModes(modes:HudShotMode[] | null, selected:number = 0):void {
    modesBox.style.display = modes ? "flex" : "none";
    modesBox.replaceChildren(...(modes ?? []).map(({ key, label, color }, i) => {
        const chip = document.createElement("div");
        Object.assign(chip.style, {
            display:"flex", alignItems:"center", gap:"6px", padding:"5px 10px", borderRadius:"14px",
            border:`2px solid ${i === selected ? TEXT_COLOR : "transparent"}`,
            background:"rgba(0, 0, 0, .3)", opacity: i === selected ? "1" : ".65",
        });
        const swatch = document.createElement("div");
        Object.assign(swatch.style, {
            width:"12px", height:"12px", borderRadius:"50%", background:color.toHexString(), boxShadow:"0 0 4px rgba(0, 0, 0, .6)",
        });
        chip.append(`${key} `, swatch, ` ${label}`);
        return chip;
    }));
}
// Affiche / cache tout le HUD (écran titre, transitions, fin)
export function setHudVisible(visible:boolean):void {
    layer.style.display = visible ? "block" : "none";
}
// Remplit la pastille d'un tableau avec sa couleur
export function fillHudColor(name:string, color:Color3):void {
    const index = COLORS.LIST.findIndex(entry => entry.NAME === name);
    if( index >= 0 ) dots[index].style.backgroundColor = color.toHexString();
}
// Viseur au centre de l'écran (quand le pistolet est en main)
export function setCrosshair(visible:boolean):void {
    crosshairWanted = visible;
}

/* MISE À JOUR */
// Premier message disponible, et viseur seulement souris capturée
hooksRenderLoop.set('hud.update', () => {
    let text:string | null = null;
    for( const getMessage of hudMessages.values() ) {
        text = getMessage();
        if( text ) break;
    }
    if( text !== shownMessage ) {
        message.textContent = text ?? "";
        shownMessage = text;
    }
    const locked = document.pointerLockElement !== null;
    crosshair.style.display = crosshairWanted && locked ? "block" : "none";
});
