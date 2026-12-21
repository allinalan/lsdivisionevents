# lsdivisionevents.com

The team website for Dante Reynolds's events teams (Lone Star and Gulf Coast). It replaces his Squarespace site and keeps
his domain. Built by All In Automation, 2026-12-21.

- `node build.js` writes the site to `docs/`, which GitHub Pages serves. Commit `docs/` with the change.
- `node tests/run.js` builds and checks it. Run it before every push.
- `node build.js --preview` writes the one-page private preview to `preview/` (not in git).

It is an exact replica of the Squarespace site as it stood on 2026-12-21: same pages, addresses, words, colours and
layout, on a computer and a phone. Change nothing about the look unless Dante asks.

| To change | Edit |
|---|---|
| A button, link, script or words on a page | `src/pages/<page>.html` (the home page is `index.html`; `test` is Important Dates, `pricing-services` is Documents, `scripts-videos-audios` is Service & Sales Events, `new-page-2` is Workshop Videos, `new-page-3` is Mall Program) |
| A meeting, shift picking or workshop | `src/events.json` (Central time; it leaves the list by itself when it's over) |
| Menu, business name, old addresses | `src/site.json` |
| Videos, recordings, photo rows | the `{{video}}`, `{{audio}}`, `{{grid}}`, `{{strip}}` lines in a page; what each takes is in `build.js` |

What differs from the original, on purpose: the footer names D Reynolds Management INC instead of "Powered by
Squarespace"; past meetings (about 190 pages, some with Zoom passwords) were left behind; and the body lettering is a
close free match (`src/fonts/`), because his font, Minerva Modern, is licensed through Squarespace and can't be copied.

Moving the domain: `CUTOVER.md`.
