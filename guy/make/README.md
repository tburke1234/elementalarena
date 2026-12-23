# How the real guy is made

These scripts turn the free MakeHuman body, skin, hair and clothes (all CC0, see `LICENSE.md` in github.com/makehumancommunity/makehuman) into `guy.bin`, `guy.json` and the pictures next to them.

1. Get the MakeHuman data (Ubuntu package `makehuman-data` 1.1.1) and point `MAKEHUMAN` at its `data/` folder, with a `/` at the end.
2. `pip install numpy pillow scipy`, then make a link here called `site` that points to `..`
3. Run `python3 b1.py` (first pictures), `python3 sim.py` (drops the hoodie on him), `python3 hair.py`, `python3 tex.py` and `python3 b3.py` (final files).

Face shape: the `FACE` list in `build.py`. Hoodie, hood, cape pins: `garment.py`. Hoodie, jeans and shoe colours: `tex.py`. Moves, cape physics and light: `../guy.js`.
