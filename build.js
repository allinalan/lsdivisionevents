// Builds the site from src/. No dependencies.
//   node build.js            the site, in docs/ (GitHub Pages serves it at lsdivisionevents.com)
//   node build.js --preview  one private page holding every page, in preview/ (published as a Claude artifact)
//
//   src/site.json    live (false: built for the test address, github.io/lsdivisionevents, hidden from search), name, domain, business name, menu, old addresses
//   src/pages/*.html one page each; the first line is <!-- {"title": "...", "description": "..."} -->
//   src/data/*.json  the lists: {{rows home}} in a page draws src/data/home.json; dates.json is the calendar
const fs = require('fs');
const path = require('path');

const root = __dirname;
const preview = process.argv.includes('--preview');
const out = path.join(root, preview ? 'preview' : 'docs');
const read = (f) => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const json = (f) => JSON.parse(read(f));
const site = json('site.json');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const TEAMS = [['lsd', 'Lone Star'], ['gck', 'Gulf Coast']];

function row(it) {
  const label = `<span class="what">${esc(it.label)}${it.note ? `<small>${esc(it.note)}</small>` : ''}</span>`;
  if (it.href) return `<li${it.under ? ' class="under"' : ''}><a href="${esc(it.href)}">${label}${it.type ? `<span class="type">${esc(it.type)}</span>` : ''}</a></li>`;
  const links = TEAMS.map(([key, name]) => {
    if (!it[key]) throw new Error(`"${it.label}" has no ${key} link`);
    return `<a class="team" href="${esc(it[key])}" aria-label="${esc(it.label)}, ${name}">${name}</a>`;
  }).join('');
  return `<li class="pair">${label}<span class="teams">${links}</span></li>`;
}

function rows(name) {
  return json(`data/${name}.json`).map((sec) => {
    let group;
    const list = sec.items.map((it) => {
      const head = it.group && it.group !== group ? `<li class="group"><h3>${esc(it.group)}</h3></li>` : '';
      group = it.group;
      return head + row(it);
    }).join('\n');
    return `<section class="wrap list"><h2>${esc(sec.title)}</h2>\n<ul class="rows">\n${list}\n</ul></section>`;
  }).join('\n');
}

// "2027-01-04T10:00" on a clock in the team's time zone, as a moment
function moment(local) {
  const asUtc = new Date(`${local}:00Z`);
  const seen = new Date(asUtc.toLocaleString('en-US', { timeZone: site.timeZone }) + ' UTC');
  return new Date(asUtc.getTime() + (asUtc - seen));
}
const stamp = (d) => d.toISOString().replace(/[-:]|\.\d+/g, '');
const say = (d, o) => d.toLocaleString('en-US', { timeZone: site.timeZone, ...o });

function dates(kind, max) {
  const all = json('data/dates.json').map((d) => ({ ...d, from: moment(d.start), to: moment(d.end) })).sort((a, b) => a.from - b.from);
  const one = (d) => {
    if (!site.teams[d.team]) throw new Error(`dates.json: no team called ${d.team}`);
    const cal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(d.title)}&dates=${stamp(d.from)}/${stamp(d.to)}&location=${encodeURIComponent(d.where)}`;
    const hour = { hour: 'numeric', minute: '2-digit' };
    return `<li data-end="${d.to.toISOString()}"><time datetime="${d.from.toISOString()}"><b>${say(d.from, { month: 'short' })} ${say(d.from, { day: 'numeric' })}</b>${say(d.from, { weekday: 'long' })}, ${say(d.from, { year: 'numeric' })}</time>
<div><h3>${esc(d.title)}</h3><p>${kind === 'next' ? `${esc(site.teams[d.team])}. ` : ''}${say(d.from, hour)} to ${say(d.to, hour)} Central. ${esc(d.where).replace(/[\d-]{10,}/g, '<span class="nowrap">$&</span>')}.</p>${kind === 'next' ? '' : (d.notes || []).map((n) => `<p>${esc(n)}</p>`).join('')}<a href="${esc(cal)}">Add to Google Calendar</a></div></li>`;
  };
  const list = (ds, attr = '') => `<ul class="dates"${attr}>${ds.map(one).join('\n')}</ul><p class="empty"${ds.length ? ' hidden' : ''}>No dates posted yet.</p>`;
  if (kind === 'next') return list(all, ` data-max="${max}"`);
  return Object.entries(site.teams).map(([key, name]) => `<section><h2>${esc(name)}</h2>${list(all.filter((d) => d.team === key))}</section>`).join('\n');
}

const photos = () => fs.readdirSync(path.join(root, 'src/img')).filter((f) => /^team-\d+\.jpg$/.test(f)).sort()
  .map((f, i) => `<img loading="lazy" src="/img/${f}" height="320" alt="Team photo ${i + 1}">`).join('');

function page(name) {
  const raw = read(`pages/${name}.html`);
  const head = raw.match(/^<!--\s*(\{.*?\})\s*-->\n/);
  if (!head) throw new Error(`${name}: the first line must be <!-- {"title": "..."} -->`);
  const body = raw.slice(head[0].length)
    .replace(/\{\{rows ([\w-]+)\}\}/g, (_, n) => rows(n))
    .replace(/\{\{dates (\w+) ?(\d*)\}\}/g, (_, k, n) => dates(k, n))
    .replace(/\{\{photos\}\}/g, photos);
  if (body.includes('{{')) throw new Error(`${name}: a {{...}} this build doesn't know`);
  return { name, ...JSON.parse(head[1]), body: body.trim() };
}

// At the test address the site sits in a folder, so every inside link starts with it
const base = site.live ? '' : '/lsdivisionevents';
const place = (html) => html.replace(/(href|src)="\/(?!\/)/g, `$1="${base}/`).replace(/(content="0; url=)\//g, `$1${base}/`);

const nav = (here) => site.nav.map(([label, href]) => `<a href="${href}"${href === here ? ' aria-current="page"' : ''}>${esc(label)}</a>`).join('');
const header = (here) => `<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="bar"><a class="brand" href="/">${esc(site.name)}</a><button type="button" aria-expanded="false" aria-controls="menu">Menu</button></div><nav id="menu" aria-label="Main">${nav(here)}</nav></header>`;
const footer = `<footer><div class="wrap"><p class="biz">${esc(site.business)}</p>
<p>${esc(site.business)} runs the Lone Star and Gulf Coast events teams.</p>
<p><a href="${site.privacy}">Privacy Policy</a> <a href="${site.terms}">Terms &amp; Conditions</a></p>
<p>© ${new Date().getFullYear()} ${esc(site.business)}. All rights reserved.</p></div></footer>`;
const doc = (title, meta, body) => `<!DOCTYPE html>
<html lang="en">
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

const pages = fs.readdirSync(path.join(root, 'src/pages')).filter((f) => f.endsWith('.html')).map((f) => page(f.slice(0, -5)));
const names = new Set(pages.map((p) => p.name));

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const d of preview ? ['img', 'fonts'] : ['img', 'fonts', 's']) fs.cpSync(path.join(root, 'src', d), path.join(out, d), { recursive: true });
fs.copyFileSync(path.join(root, 'src/site.css'), path.join(out, 'site.css'));
fs.copyFileSync(path.join(root, 'src/site.js'), path.join(out, 'site.js'));

if (preview) {
  const order = ['index', ...site.nav.map(([, href]) => href.slice(1))];
  const body = order.map((n) => `<div class="page" id="${n === 'index' ? 'home' : n}">${pages.find((p) => p.name === n).body}</div>`).join('\n');
  const html = doc(`${site.name} website preview`,
    `<meta name="claude:search" content="Private preview of the ${esc(site.name)} team website: a home page of schedule, form and policy links for the Lone Star and Gulf Coast teams, plus dates, scripts, documents, storage and mall pages.">`,
    `${header('')}\n<main id="main">\n${body}\n</main>\n${footer}`)
    .replace(/href="\/"/g, 'href="#home"')
    .replace(/href="\/([\w-]+)"/g, (m, n) => (names.has(n) ? `href="#${n}"` : m))
    .replace(/href="\/s\//g, `href="https://${site.domain}/s/`)
    .replace(/(href|src)="\/(?!\/)/g, '$1="');
  fs.writeFileSync(path.join(out, 'index.html'), html);
} else {
  for (const p of pages) {
    const here = p.name === 'index' ? '/' : `/${p.name}`;
    const meta = [p.description && `<meta name="description" content="${esc(p.description)}">`,
      p.name === '404' || !site.live ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="https://${site.domain}${here}">`].filter(Boolean).join('\n');
    // /name.html answers at /name on GitHub Pages
    fs.writeFileSync(path.join(out, `${p.name}.html`), place(doc(p.name === 'index' ? site.name : `${p.title} | ${site.name}`, meta, `${header(here)}\n<main id="main">\n${p.body}\n</main>\n${footer}`)));
  }
  for (const [old, to] of Object.entries(site.moved)) {
    if (names.has(old)) throw new Error(`${old} is both a page and an old address`);
    fs.writeFileSync(path.join(out, `${old}.html`), place(`<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>Moved</title><link rel="canonical" href="https://${site.domain}${to}"><meta http-equiv="refresh" content="0; url=${to}"><p>This page moved: <a href="${to}">go to it</a>.</p></html>\n`));
  }
  if (site.live) fs.writeFileSync(path.join(out, 'CNAME'), `${site.domain}\n`);
  fs.writeFileSync(path.join(out, '.nojekyll'), '');
}
console.log(`built ${path.basename(out)}/: ${pages.length} pages`);
