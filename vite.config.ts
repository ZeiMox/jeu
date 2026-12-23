import { existsSync, readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";

const MIME:Record<string, string> = {
    glb : "model/gltf-binary",
    webp: "image/webp",
    svg : "image/svg+xml",
};

function inlineAssets(text:string):string {
    return text.replace(/"\/([\w./-]+\.(glb|webp|svg))"/g, (match, path:string, extension:string) => {
        const file = `public/${path}`;
        return existsSync(file) ? `"data:${MIME[extension]};base64,${readFileSync(file).toString("base64")}"` : match;
    });
}

const singleFile:Plugin = {
    name   : "limbes-single-file",
    apply  : "build",
    enforce: "post",
    transform(code, id) {
        return id.replace(/\\/g, "/").endsWith("src/painting/config.ts") ? { code:inlineAssets(code), map:null } : null;
    },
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
        modulePreload        : false,
        copyPublicDir        : false,
        chunkSizeWarningLimit: 20000,
        rolldownOptions      : {
            checks: { emptyImportMeta:false },
            output:{ format:"iife", codeSplitting:false },
        },
    },
});
