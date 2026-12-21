# Trois scénarios de partie complète

Chaque scénario va du réveil à l'écran de fin. Ils servent de liste de test avant un rendu.
Dernier passage : 21 décembre 2026, sur une version de test du build à fichier unique, ouverte depuis le disque dans
Chrome. Un script tenait les commandes (marche, sauts, visée, clics) : la fluidité et le plaisir de jeu se jugent à la main.

## 1. Le visiteur appliqué

Il suit le jeu dans l'ordre, sans se tromper. Durée : environ 8 minutes de jeu.

| Étape | Ce qu'il fait | Résultat attendu |
|---|---|---|
| Couloir | Monte dans le wagon (E) | Le wagon démarre en douceur et s'arrête devant *Le Voyageur* |
| Friedrich | Gravit le sentier, monte sur le rocher | Plan du voyageur, puis pistolet, éclat vert et cadre de sortie |
| Van Gogh | Peint avec les trois modes pendant 2 minutes | L'éclat jaune et la sortie apparaissent |
| Martin | Monte les cinq escaliers, abat les diablotins, bat Satan | Trois phases ; la sortie n'apparaît qu'à sa mort |
| Fin | Clique sur le levier, passe la porte | Levier animé, porte ouverte, fondu au blanc, « Rejouer » |

## 2. Le maladroit

Il tombe, brûle, perd. Rien ne doit le bloquer, et il n'y a jamais de game over.

| Étape | Ce qu'il fait | Résultat attendu |
|---|---|---|
| Couloir | Part à pied sans le wagon | La brume l'arrête ; il peut revenir au wagon |
| Friedrich | Tombe du bord, d'un trou, d'un trou à pierres | Ramené chaque fois sur le sentier, près de l'endroit de la chute |
| Van Gogh | Ne tire jamais | La sortie s'ouvre quand même au bout de 2 minutes |
| Martin | Reste immobile, puis plonge dans la lave | Ramené au dernier palier |
| Satan | Perd ses cinq vies, puis gagne ; tombe du toit | Le combat reprend au sommet ; la chute ramène au sommet |
| Fin | Levier, porte | Écran de fin |

## 3. Le curieux

Il essaie de casser le jeu : mauvais ordre, touches n'importe quand, retours en arrière.

| Étape | Ce qu'il fait | Résultat attendu |
|---|---|---|
| Couloir | Recule, pousse les murs, martèle E, saute en roulant, Alt+Tab | Reste dans le décor, reste à bord en marche, ne marche pas tout seul |
| Couloir | Va à pied vers le tableau suivant | Arrêté par la brume |
| Friedrich | Appuie partout pendant l'entrée, sort sans l'éclat | Le wagon ne repart pas et l'écran dit pourquoi ; en revenant, on arrive au sommet |
| Van Gogh | Essaie de sortir trop tôt, tire en rafale, file au cadre sans l'éclat | Sortie fermée avant la fin ; E devant le cadre ramasse d'abord l'éclat, puis fait sortir |
| Martin | Bat Satan au tir simple, sort sans l'éclat, revient | Satan reste vaincu, l'éclat est toujours là |
| Fin | Pousse la porte fermée, clique loin du levier, puis sur le levier plusieurs fois | Seul le levier ouvre la porte ; les clics en trop sont sans effet |
