# NomiTomo

A walk down a covered alley with six rooms, plus Menu, About, Team and Contact. Astro and three.js.

    npm install
    npm run dev
    npm run build        # BASE=/sub-folder npm run build when it is not served from the root

- `src/data/copy.json` – every word on the pages. Text in [square brackets] is still needed from the restaurant.
- `src/data/rooms.json` – the rooms: order, phone crop (`focus`), depth (`near`, `far`), description
- `src/alley/` – `walk.js` how you move, `eye.js` the camera, `rooms.js` photographs with depth, `street.js` timber, lanterns and floor, `film.js` the film stock (`LOOK`)
- `npm run prep` – makes the web pictures from the original stills in `source/`, which are not in this repo
- `CLAUDE.md` – fuller notes, for Claude Code and for people
