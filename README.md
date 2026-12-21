# lsdivisionevents.com

The team website for Dante Reynolds's events teams (Lone Star and Gulf Coast). It replaces his Squarespace site and keeps
his domain. Built by All In Automation, 2026-12-21.

- `node build.js` writes the site to `docs/`, which GitHub Pages serves. Commit `docs/` with the change.
- `node tests/run.js` builds and checks it. Run it before every push.
- `node build.js --preview` writes the one-page private preview to `preview/` (not in git).

| To change | Edit |
|---|---|
| A schedule, form or policy link on the home page | `src/data/home.json` |
| A meeting, shift picking or workshop | `src/data/dates.json` (Central time; it drops off by itself when it's over) |
| A script or video | `src/data/scripts.json`, `workshop-videos.json` |
| Other links | `src/data/documents.json`, `storage.json`, `mall.json`, `service.json` |
| Words on a page | `src/pages/<page>.html` |
| Menu, business name, old addresses | `src/site.json` |

Moving the domain: `CUTOVER.md`.
