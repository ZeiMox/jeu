import { HUD } from "./config.ts";

const { FONT } = HUD;
const PAPER = "#eef5f0";
const INK   = "#5d6f66";

//ecran qui couvre le jeu
function createLayer(id:string, background:string):HTMLDivElement {
    const layer = document.createElement("div");
    layer.id = id;
    Object.assign(layer.style, {
        position      : "fixed",
        inset         : "0",
        display       : "none",
        flexDirection : "column",
        alignItems    : "center",
        justifyContent: "center",
        textAlign     : "center",
        background,
        color         : INK,
        fontFamily    : FONT,
    });
    document.body.appendChild(layer);
    return layer;
}
//pour ajouter une ligne de texte sur l'ecran
function addText(parent:HTMLElement, text:string, style:Partial<CSSStyleDeclaration>):HTMLDivElement {
    const line = document.createElement("div");
    line.textContent = text;
    Object.assign(line.style, style);
    parent.appendChild(line);
    return line;
}
// ecran avec le titre
const title = createLayer("title", `radial-gradient(circle at 50% 45%, #ffffff 0%, ${PAPER} 55%, #d7e6dd 100%)`);
title.style.cursor = "pointer";
addText(title, "Les Limbes", { fontSize:"72px", letterSpacing:".12em", fontWeight:"normal", marginBottom:"12px" });
addText(title, "Un couloir blanc. Des tableaux. Une lumière, au loin.", { fontSize:"20px", fontStyle:"italic", marginBottom:"48px" });
addText(title, "ZQSD / flèches : se déplacer · Souris : regarder · Espace : sauter", { fontSize:"16px", marginBottom:"6px" });
addText(title, "E : monter, descendre, entrer dans un tableau, ramasser · Clic : tirer, actionner", { fontSize:"16px", marginBottom:"48px" });
//texte qui clignote
const startLine = addText(title, "Chargement…", { fontSize:"22px", letterSpacing:".08em" });
let titleReady = false;
startLine.animate([{ opacity:1 }, { opacity:.35 }, { opacity:1 }], { duration:2400, iterations:Infinity });

const fade = createLayer("whiteFade", "#ffffff");
fade.style.pointerEvents = "none";

//ecran de fin
const end = createLayer("end", "#ffffff");
addText(end, "Les Limbes", { fontSize:"56px", letterSpacing:".12em", marginBottom:"18px" });
addText(end, "La lumière garde son mystère.", { fontSize:"20px", fontStyle:"italic", marginBottom:"8px" });
addText(end, "Merci d'avoir joué.", { fontSize:"18px", marginBottom:"40px" });
//bouton qui recharge la page pour rejouer
const replay = document.createElement("button");
replay.textContent = "Rejouer";
Object.assign(replay.style, {
    fontFamily: FONT,
    fontSize  : "18px",
    color     : INK,
    background: PAPER,
    border    : `1px solid ${INK}`,
    padding   : "10px 28px",
    cursor    : "pointer",
});
replay.addEventListener("click", () => window.location.reload());
end.appendChild(replay);
//affuche l'ecran et lace le jeu au clic
export function showTitleScreen(start:() => void):void {
    title.style.display = "flex";
    const onClick = () => {
        if( !titleReady ) return;
        title.removeEventListener("click", onClick);
        title.style.display = "none";
        start();
    };
    title.addEventListener("click", onClick);
}
//indique que le jeu est pret
export function setTitleReady():void {
    titleReady = true;
    startLine.textContent = "Cliquer pour commencer";
}
//on règle l'opacity
export function setWhiteFade(opacity:number):void {
    fade.style.display = opacity > 0 ? "flex" : "none";
    fade.style.opacity = `${opacity}`;
}
//ecran de fin
export function showEndScreen():void {
    end.style.display = "flex";
}
