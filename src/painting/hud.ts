import { type Color3 } from "@babylonjs/core";
import { COLORS, HUD } from "./config.ts";
import { hooksRenderLoop } from "./controls/refresh.ts";

//chaque partie du jeu ajoute une fonction qui renvoit du texte ou null
const { DOT_SIZE, FONT, TEXT_COLOR } = HUD;
export const hudMessages:Map<string, () => string | null> = new Map();
let shownMessage:string | null = null;
let crosshairWanted = false;


//calque qui couvre l'ecran mais laisse passer le clic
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

//hud en haut à gauche des couleurs 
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
//message d'aide en bas de l'ecran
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

//le viseur au centre de l'ecran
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

//les modes de tirs
const modesBox = document.createElement("div");
Object.assign(modesBox.style, {
    position: "absolute", right:"18px", bottom:"18px", display:"none", gap:"8px", fontSize:"16px",
});
layer.appendChild(modesBox);

//hud du boss avec sa barre de vie 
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

//on export l'etat du boss
export type HudBoss = { name:string, health:number, shield:number | null, lives:number, maxLives:number };
//on met à jour la barre du boss
export function setBossBar(boss:HudBoss | null):void {
    bossBox.style.display = boss ? "block" : "none";
    if( !boss ) return;
    bossName.textContent = boss.name;
    bossFill.style.width = `${Math.max(boss.health, 0) * 100}%`;
    shieldTrack.style.display = boss.shield === null ? "none" : "block";
    shieldFill.style.width = `${Math.max(boss.shield ?? 0, 0) * 100}%`;
    livesRow.textContent = "✦".repeat(boss.lives) + "✧".repeat(Math.max(boss.maxLives - boss.lives, 0));
}
//un mode de tir avec sa touche,nom,couleur
export type HudShotMode = { key:string, label:string, color:Color3 };

//on affiche les mode de tir avec en entouré celui choisi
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

//affiche ou cache l'hud
export function setHudVisible(visible:boolean):void {
    layer.style.display = visible ? "block" : "none";
}

//on remplit la pastille de la couleur collectée
export function fillHudColor(name:string, color:Color3):void {
    const index = COLORS.LIST.findIndex(entry => entry.NAME === name);
    if( index >= 0 ) dots[index].style.backgroundColor = color.toHexString();
}

//on affiche le viseur seulement quand la souris bouge
export function setCrosshair(visible:boolean):void {
    crosshairWanted = visible;
}
//on affiche le premier message dispo et modif que si le texte change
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
