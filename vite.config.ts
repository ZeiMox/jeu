import { existsSync, readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";

/*
    Configuration de Vite.
    Consigne du rendu : le build s'ouvre d'un double-clic sur index.html, sans serveur ni installation.
    Or, sans serveur (file://), un navigateur refuse les modules JavaScript et le chargement de fichiers voisins.
    Le build tient donc dans un seul fichier HTML : code, style, modèles 3D et images compris.
 */

/* VARIABLES */
// Types des fichiers de public/ intégrés au build
const MIME:Record<string, string> = {
    glb : "model/gltf-binary",
    webp: "image/webp",
    svg : "image/svg+xml",
};

/* OUTILS */
// Remplace les chemins "/dossier/fichier.ext" d'un texte par le contenu du fichier de public/ (data URI)
function inlineAssets(text:string):string {
    return text.replace(/"\/([\w./-]+\.(glb|webp|svg))"/g, (match, path:string, extension:string) => {
        const file = `public/${path}`;
        return existsSync(file) ? `"data:${MIME[extension]};base64,${readFileSync(file).toString("base64")}"` : match;
    });
}

/* PLUGIN */
const singleFile:Plugin = {
    name   : "limbes-single-file",
    apply  : "build",
    enforce: "post",
    // Modèles et images : leurs chemins sont dans config.ts
    transform(code, id) {
        return id.replace(/\\/g, "/").endsWith("src/painting/config.ts") ? { code:inlineAssets(code), map:null } : null;
    },
    // Script et style écrits dans la page, script en fin de body (le canvas doit exister)
    generateBundle(_, bundle) {
        const html = bundle["index.html"];
        if( html?.type !== "asset" ) return;
        let script = "";
        let style  = "";
        for( const [name, file] of Object.entries(bundle) ) {
            if( file.type === "chunk" ) script += file.code;
            else if( name.endsWith(".css") ) style += file.source;
            else continue;
            delete bundle[name];
        }
        html.source = inlineAssets(String(html.source))
            .replace(/\s*<script type="module"[^>]*><\/script>/, "")
            .replace(/\s*<link rel="(?:stylesheet|modulepreload)"[^>]*>/g, "")
            .replace("</head>", () => `<style>${style}</style>\n  </head>`)
            .replace("</body>", () => `<script>${script.replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--")}</script>\n  </body>`);
    },
};

export default defineConfig({
    plugins: [singleFile],
    build  : {
        modulePreload        : false, // Aucun fichier à précharger
        copyPublicDir        : false, // Tout ce qui sert au jeu est déjà dans la page
        chunkSizeWarningLimit: 20000, // Un seul gros fichier : c'est voulu
        rolldownOptions      : {
            checks: { emptyImportMeta:false }, // Babylon : code de secours, jamais exécuté dans un navigateur
            output:{ format:"iife", codeSplitting:false },
        },
    },
});
