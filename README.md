# Dust Racing 2D — Édition Web

Cette adaptation utilise du code de Dust Racing 2D par Jussi Lind, sous licence GPL v3 ou ultérieure. Les circuits, l’interface, la simulation des courses et le rendu sont propres à cette édition. Les illustrations du menu ont été générées pour ce projet. Le jeu ne charge aucun fichier externe.

## Circuits et records

Les 13 circuits utilisent le même moteur WebAssembly et les mêmes commandes. Le bouton « 13 circuits » ouvre la grille complète. Les identifiants 0 à 2 restent associés à Canyon rouge, Lac Boréal et Port de nuit pour conserver les records locaux. Les neuf nouveaux tracés en GT utilisent les identifiants 3 à 11. Anegada, identifiant 12, se joue en Moke sur le sable.

Le paramètre `?circuit=anegada` présélectionne cette course dans le menu. Le tracé s’inspire de la carte touristique de l’île et de ses routes de sable. Les distances et les virages sont adaptés au jeu. Les dix repères sont définis dans race.js. Le dessin des Moke et des décors de l’île se trouve dans island.js.

### Panneaux d’Anegada

Les lettres peintes d’Anegada se trouvent près de la grille de départ et l’enseigne de Cow Wreck Beach au nord-ouest du circuit. Dans le menu Pause, toucher une vignette pour agrandir le panneau. Le chronomètre reste arrêté jusqu’à la reprise de la course.

Les deux illustrations ont été recréées avec Image Gen puis encodées en WebP transparent. Le jeu les charge à la sélection d’Anegada. Le fichier island.js fixe les coordonnées des panneaux et les place dans les cases 12 et 15 de la texture des Moke. Le rendu WebGPU et le rendu Canvas 2D compensent la rotation de la caméra pour garder les deux enseignes lisibles.

## Moteur de conduite

Révision utilisée le 23 décembre 2026
https://github.com/juzzlin/DustRacing2D/tree/d36b50638685e871c688d421569ccc5384c239a6/src/game

- gearbox.cpp et gearbox.hpp reprennent la boîte de vitesses. L’état est accessible à l’interface WebAssembly.
- physics.cpp adapte Car::steer, Car::accelerate, Tire::onStepTime et AI::steerControl. Le calcul simplifié à deux essieux remplace l’intégration de MCWorld. Les unités et les coefficients sont adaptés à la piste Web.
- race.js gère les trajectoires, les chocs, le classement et la progression sur la ligne médiane. La simulation avance par pas de 1/60 s.
- render.js contient les shaders WGSL et le rendu Canvas 2D de repli. Les éléments graphiques sont dessinés dans artwork.js, vehicles.js et scenery.js.

## Exécution et compilation

Servir le dossier dist par HTTP local ou HTTPS. Par exemple, depuis le dossier du projet, exécuter la commande suivante puis ouvrir http://localhost:8000/

    python3 -m http.server 8000 --directory dist

La version compilée de physics.wasm est incluse. Pour la reconstruire avec Zig 0.14.1, depuis le dossier du projet, exécuter les commandes suivantes.

    python3 -m pip install --target dist/build ziglang==0.14.1
    sh dist/build.sh

Le dossier temporaire dist/build doit rester hors de la publication. Avec Zig 0.14.1 installé dans le PATH, seule la seconde commande est nécessaire. Utiliser Node.js 22.12 ou plus récent pour les tests.

    node checks.mjs
    node check-race.mjs

## Commandes et licences

En paysage, la direction se trouve à gauche et les pédales à droite. Les flèches ou WASD conviennent au clavier. Maintenir le frein à l’arrêt engage la marche arrière. La touche R replace le véhicule. La touche P met le jeu en pause.

Consulter dist/COPYING.txt pour la licence du jeu et les fichiers de licence OFL pour Anton et Barlow Condensed. Les paramètres et les meilleurs temps sont conservés dans le navigateur de l’appareil.
