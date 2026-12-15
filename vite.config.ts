import { defineConfig } from "vite";

/*
    Configuration de Vite pour le build de production.
    - Babylon.js est volumineux : le jeu tient en un gros fichier, la limite d'avertissement est relevée.
    - L'inspecteur (chargé seulement en debug) embarque Fluent UI, dont les directives « use client »
      (propres à React côté serveur) n'ont pas de sens ici : leurs avertissements sont ignorés.
 */
export default defineConfig({
    build: {
        chunkSizeWarningLimit: 8000,
        rolldownOptions: {
            onwarn(warning, warn) {
                if( warning.code === "MODULE_LEVEL_DIRECTIVE" ) return;
                warn(warning);
            },
        },
    },
});
