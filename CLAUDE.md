# NomiTomo

A demo website for a real venue that is still being built. A street film leads into a covered alley; you walk past six rooms, and there are Menu, About, Team and Contact pages. Static site: Astro and three.js, no backend.

Live: https://billwjo.github.io/namitomo-alley-walk/ — every push to `main` publishes there.

## Commands

    npm ci
    npm run dev                                   # http://localhost:4321
    BASE=/namitomo-alley-walk npm run build       # what the live site runs; expect 7 pages
    npm run prep                                  # remake web pictures; needs source/

Node 22.23.4 or newer. When an agent starts `astro dev` it runs in the background: stop it with `npx astro dev stop`.

## Where things are

- `src/data/copy.json` all the words, including the menu. `src/data/rooms.json` the rooms: order, phone crop, depth, description.
- `src/alley/` the 3D walk: `main.js` ties it together (film → entering → alley → leaving), `walk.js` movement, `eye.js` camera, `rooms.js` photographs with depth and video, `reel.js` the street film, `street.js` timber, lanterns, floor, `film.js` the film look, `control.js` touch, mouse and keys, `plan.js` sizes.
- `src/sound/sound.js` voices and music; volumes are at the top. `tools/music.mjs` generates the stand-in music (needs ffmpeg).
- `src/pages/`, `src/layouts/`, `src/components/`, `src/styles/site.css` the pages.
- `public/rooms/<id>` per room: `.webp` and `-s.webp` (phone) stills, `-depth.png`, `.mp4`. `public/film/` street film, wide and `-s` upright. `public/audio/`, `public/print/` (menu artwork).
- `source/` the originals, only on the owner's computer and never in git: `stills/<id>.png`, `videos/rooms/<id>.mp4`, `videos/film/street.mp4`, `brief/`.

Room ids: `sake`, `host`, `kissaten`, `yatai`, `donburi`, `pachinko`. Files are named by id everywhere.

## Rules

- This repo is public. Never commit `source/`, private details or credentials.
- Don't invent facts about the restaurant. Text in [square brackets] is waiting for the real thing. Keep `noindex`.
- The look is photographic, like 1990s film. Standing at a room must show the supplied still exactly.
- Movement is calm: about 4.4 s from room to room, and the view never turns faster than 90° a second. Faster was disorienting.
- Sound is quiet, with no hiss or noise beds.
- Build internal links with `link()` from `src/components/url.js`; the live site is in a sub-folder.
- Phones may block video until a tap. Keep the "Play film" fallback and the `wake()` calls, and create clips with `clip()` so they are in the page.
- Respect reduced motion: no film, no walking, straight cuts.

## Before calling it done

There is no test suite. Build, then look at it in a browser at desktop and phone size: film, title, Enter, all six rooms, menu, back to the film. Check the console for errors. Safari on a real iPhone behaves differently, so say if it wasn't tried.

## Publishing

Pushing to `main` changes the live site at once, so only do it when the owner says so. Everyone else: work on a branch in a fork and open a pull request; don't merge it.
