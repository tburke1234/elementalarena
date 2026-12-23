# Elemental arena

A voxel fighting game. Play it at https://tburke1234.github.io/elementalarena/

Add a room code to the link to play a friend: `/elementalarena/#1` (or `/elementalarena/1`). The first person in makes the room, the second one joins it.

Plain HTML and JavaScript, no build step. Element names and mixes live in `elements.js`, what each power does in `powers.js` and `powers2.js`, and the voxel models in `shapes.js`. The site is served from the `gh-pages` branch, so push changes there as well as to `main`. Run `node stamp.js` before every commit: it keeps browsers from mixing old and new files. Uses three.js and PeerJS (both MIT).

`guy/` is a separate page with a smooth, realistic version of the hero: https://tburke1234.github.io/elementalarena/guy/. His body, skin, hair and base clothes come from MakeHuman (CC0). How he is built is in `guy/make/`.
