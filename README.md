# NomiTomo alley

    npm install
    npm run dev      # work on it
    npm run build    # static site in dist/, for any web host

- `src/config.js` – length of the alley, where it ends, how far ahead lanterns light
- `src/world/ink.js` – surface shader: two-tone light, textures, wet ground
- `src/world/film.js` – outlines, glow, grain, dust, mask views (strengths in `LOOK`)
- `src/world/art.js` – placeholder artwork, to be swapped for real illustrations
- `src/waypoints/` – one file per stop; order is set in `index.js`

Opening with `npm run dev` exposes `window.alley` in the console for debugging.
