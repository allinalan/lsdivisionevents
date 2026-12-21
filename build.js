// Builds the site from src/. No dependencies.
//   node build.js            the site, in docs/ (GitHub Pages serves it at lsdivisionevents.com)
//   node build.js --preview  one private page holding every page, in preview/ (published as a Claude artifact)
//
//   src/site.json    live (false: built for the test address, github.io/lsdivisionevents, hidden from search), name, domain, business name, menu, event lists
//   src/pages/*.html one page each; the first line is <!-- {"title": "..."} -->
//   src/events.json  the meetings, Central time; an address starts with the list the meeting belongs to
const fs = require('fs');
const path = require('path');

const root = __dirname;
const preview = process.argv.includes('--preview');
const out = path.join(root, preview ? 'preview' : 'docs');
const read = (f) => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const site = JSON.parse(read('site.json'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const bar = (s) => s.split(' | ');

// The blocks a page can ask for, one per line: {{video ID height% | caption}}
const blocks = {
  video(arg) {
    const [spec, ...words] = bar(arg);
    const [id, ratio] = spec.trim().split(' ');
    const caption = words.join(' | ').trim();
    const player = preview // a private preview page can't hold a YouTube player, so it shows the video's picture
      ? `<a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener" aria-label="Play on YouTube"><img src="/video/${id}.jpg" alt=""><span class="tube"></span></a>`
      : `<iframe src="https://www.youtube.com/embed/${id}" title="${esc(caption || 'Video')}" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    return `<div class="block"><div class="video" style="padding-bottom:${ratio}%">${player}</div>${caption ? `<p class="caption">${esc(caption)}</p>` : ''}</div>`;
  },
  audio(arg) {
    const [file, title, author] = bar(arg);
    return `<div class="block"><div class="audio"><button type="button" aria-label="Play ${esc(title)}"></button><div class="track"><span class="played"></span><p>${esc(title)}<small>${esc(author)}</small></p><time></time></div><audio preload="none" src="/audio/${file.trim()}"></audio></div></div>`;
  },
  marquee: (words) => `<div class="block"><h1 class="marquee"><span class="run"><span>${esc(words)}</span>${`<span aria-hidden="true">${esc(words)}</span>`.repeat(9)}</span></h1></div>`,
  // {{strip}}: the sliding team photos. {{grid 3 pack}}: src/img/pack-*.jpg, squares, 3 to a row; add "enlarge" and a click opens them full size
  strip: () => `<div class="block gallery"><div class="strip"><div class="reel">${pictures('team').map((f, i) => `<img src="/img/${f}" alt="Team photo ${i + 1}">`).join('')}</div><button type="button" class="back" aria-label="Previous photo"></button><button type="button" class="next" aria-label="Next photo"></button></div></div>`,
  grid(arg) {
    const [across, name, enlarge] = arg.split(' ');
    const photo = (f, i) => `<img src="/img/${f}" alt="${esc(name.replace('-', ' '))}, photo ${i + 1}">`;
    return `<div class="block gallery"><div class="grid" style="--across:${across}">${pictures(name).map((f, i) => (enlarge ? `<button type="button" class="enlarge">${photo(f, i)}</button>` : photo(f, i))).join('')}</div></div>`;
  },
};
const pictures = (name) => fs.readdirSync(path.join(root, 'src/img')).filter((f) => new RegExp(`^${name}-\\d+\\.jpg$`).test(f)).sort();

function page(name) {
  const raw = read(`pages/${name}.html`);
  const head = raw.match(/^<!--\s*(\{.*?\})\s*-->\n/);
  if (!head) throw new Error(`${name}: the first line must be <!-- {"title": "..."} -->`);
  const body = raw.slice(head[0].length).replace(/\{\{(\w+) ?(.*?)\}\}/g, (all, kind, arg) => {
    if (!blocks[kind]) throw new Error(`${name}: this build doesn't know ${all}`);
    return blocks[kind](arg);
  });
  return { url: name === 'index' ? '/' : `/${name}`, ...JSON.parse(head[1]), kind: name === 'index' ? 'home' : 'page', body: body.trim() };
}

// "2027-01-04T10:00" on a clock in the team's time zone, as a moment
function moment(local) {
  const asUtc = new Date(`${local}:00Z`);
  const seen = new Date(asUtc.toLocaleString('en-US', { timeZone: site.timeZone }) + ' UTC');
  return new Date(asUtc.getTime() + (asUtc - seen));
}
const say = (d, o) => d.toLocaleString('en-US', { timeZone: site.timeZone, ...o });

const events = JSON.parse(read('events.json')).map((e) => ({ ...e, list: e.url.split('/')[1], from: moment(e.start), to: moment(e.end), body: e.body.join('\n') }));
for (const e of events) if (!site.eventLists[e.list]) throw new Error(`events.json: no list called ${e.list}`);
const clock = { hour: 'numeric', minute: '2-digit' };
const when = (e) => `<li>${say(e.from, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</li><li>${say(e.from, clock)} – ${say(e.to, clock)}</li>`;
const where = (e) => (e.where ? `<li>${esc(e.where)} <a href="https://maps.google.com/?q=${encodeURIComponent(e.where)}" target="_blank" rel="noopener">(map)</a></li>` : '');

// A list page shows what's still ahead; site.js drops a meeting once it's over
const list = (key) => ({
  url: `/${key}`, title: site.eventLists[key], kind: 'events',
  body: events.filter((e) => e.list === key).sort((a, b) => a.from - b.from).map((e) => `<article class="event" data-end="${e.to.toISOString()}"${e.to < new Date() ? ' hidden' : ''}>
<div class="tile"><span>${say(e.from, { month: 'short' })}</span><b>${say(e.from, { day: 'numeric' })}</b></div>
<div class="info"><h1><a href="${e.url}">${esc(e.title)}</a></h1><ul class="meta">${when(e)}${where(e)}</ul>
<div class="text">${e.body}</div></div></article>`).join('\n'),
});

function item(e) {
  const all = events.filter((x) => x.list === e.list).sort((a, b) => a.from - b.from);
  const i = all.indexOf(e);
  const link = (x, word) => (x ? `<div class="${word.toLowerCase()}">${word} Event: ${say(x.from, { month: 'long', day: 'numeric' })}<br><a href="${x.url}">${esc(x.title)}</a></div>` : '');
  return {
    url: e.url, title: e.title, kind: 'item',
    body: `<a class="all" href="/${e.list}">Back to All Events</a>
<article class="one"><div class="side"><h1>${esc(e.title)}</h1><ul class="meta">${when(e)}</ul>${e.where ? `<ul class="meta">${where(e)}</ul>` : ''}</div>
<div class="text">${e.body}</div></article>
<div class="pager">${link(all[i - 1], 'Earlier')}${link(all[i + 1], 'Later')}</div>`,
  };
}

// At the test address the site sits in a folder, so every inside link starts with it
const base = site.live ? '' : '/lsdivisionevents';
const place = (html) => html.replace(/(href|src)="\/(?!\/)/g, `$1="${base}/`).replace(/(content="0; url=)\//g, `$1${base}/`);

const nav = (here) => site.nav.map(([label, href]) => `<a href="${href}"${href === here ? ' aria-current="page"' : ''}>${esc(label)}</a>`).join('');
const header = (here) => `<header class="top"><a class="home" href="/">HOMEPAGE</a><a class="brand" href="/">${esc(site.name)}</a><nav aria-label="Main">${nav(here)}</nav></header>
<div class="phone"><button type="button" class="open" aria-label="Open navigation menu" aria-expanded="false"><svg viewBox="0 0 24 18" aria-hidden="true"><path d="M0 1h24M0 9h24M0 17h24"/></svg></button><a href="/">${esc(site.name)}</a></div>
<div class="overlay" role="dialog" aria-label="Menu" hidden><button type="button" class="close" aria-label="Close navigation menu"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 1.5l13 13M14.5 1.5l-13 13"/></svg></button><nav aria-label="Menu"><a href="/">HOMEPAGE</a>${nav(here)}</nav></div>`;
const footer = `<footer><p>© ${new Date().getFullYear()} ${esc(site.business)}</p></footer>`;
const doc = (title, meta, body) => `<!DOCTYPE html>
<html lang="en-US">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
${meta}
<link rel="stylesheet" href="/site.css">
</head>
<body>
${body}
<script src="/site.js"></script>
</body>
</html>
`;

const pages = [
  ...fs.readdirSync(path.join(root, 'src/pages')).filter((f) => f.endsWith('.html')).map((f) => page(f.slice(0, -5))),
  ...Object.keys(site.eventLists).map(list),
  ...events.map(item),
];
const urls = new Set(pages.map((p) => p.url));
if (urls.size !== pages.length) throw new Error('two pages have the same address');

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const d of ['img', 'fonts', 'audio', ...(preview ? ['video'] : ['s'])]) fs.cpSync(path.join(root, 'src', d), path.join(out, d), { recursive: true });
for (const f of ['site.css', 'site.js']) fs.copyFileSync(path.join(root, 'src', f), path.join(out, f));

if (preview) {
  const id = (url) => (url === '/' ? 'home' : url.slice(1).replace(/\//g, '.'));
  const body = pages.filter((p) => p.url !== '/404').sort((a, b) => (b.url === '/') - (a.url === '/'))
    .map((p) => `<main class="${p.kind}" id="${id(p.url)}">${p.body}</main>`).join('\n');
  const html = doc(`${site.name} website preview`,
    `<meta name="claude:search" content="Private preview of the ${esc(site.name)} team website: his current site rebuilt to look the same, page for page.">`,
    `${header('')}\n${body}\n${footer}`)
    .replace(/href="(\/[^"]*)"/g, (m, url) => (urls.has(url) ? `href="#${id(url)}"` : m))
    .replace(/href="\/s\//g, `href="https://${site.domain}/s/`)
    .replace(/(href|src)="\/(?!\/)/g, '$1="');
  fs.writeFileSync(path.join(out, 'index.html'), html);
} else {
  // GitHub Pages: /name.html answers at /name, but a name that is also a folder needs an index.html inside it
  const put = (url, html) => {
    const file = path.join(out, url === '/' ? 'index.html' : pages.some((p) => p.url.startsWith(`${url}/`)) ? `${url}/index.html` : `${url}.html`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, place(html));
  };
  for (const p of pages) {
    const meta = p.url === '/404' || !site.live ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="https://${site.domain}${p.url}">`;
    put(p.url, doc(p.url === '/' ? site.name : `${p.title} — ${site.name}`, meta, `${header(p.url)}\n<main class="${p.kind}">\n${p.body}\n</main>\n${footer}`));
  }
  for (const [old, to] of Object.entries(site.moved)) {
    if (urls.has(`/${old}`)) throw new Error(`${old} is both a page and an old address`);
    put(`/${old}`, `<!DOCTYPE html><html lang="en-US"><meta charset="utf-8"><title>Moved</title><link rel="canonical" href="https://${site.domain}${to}"><meta http-equiv="refresh" content="0; url=${to}"><p>This page moved: <a href="${to}">go to it</a>.</p></html>\n`);
  }
  // Jarvis, his team's assistant, reads the dates here. Never the body: some meetings carry a Zoom password
  const dates = events.map(({ url, title, start, end, where: place }) => ({ url, title, start, end, where: place || '' }));
  fs.writeFileSync(path.join(out, 'dates.json'), `${JSON.stringify(dates, null, 1)}\n`);
  if (site.live) fs.writeFileSync(path.join(out, 'CNAME'), `${site.domain}\n`);
  fs.writeFileSync(path.join(out, '.nojekyll'), '');
}
console.log(`built ${path.basename(out)}/: ${pages.length} pages`);
