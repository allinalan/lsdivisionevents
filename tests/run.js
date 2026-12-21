// node tests/run.js: builds the site, then checks what a visitor and the texting carriers need
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const docs = path.join(root, 'docs');
execFileSync('node', [path.join(root, 'build.js')], { stdio: 'inherit' });
const site = JSON.parse(fs.readFileSync(path.join(root, 'src/site.json'), 'utf8'));
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
const files = walk(docs).filter((f) => f.endsWith('.html')).map((f) => path.relative(docs, f));
const old = Object.keys(site.moved).map((n) => `${n}.html`);
const real = files.filter((f) => !old.includes(f));
const html = Object.fromEntries(files.map((f) => [f, fs.readFileSync(path.join(docs, f), 'utf8')]));
let n = 0;
const test = (name, fn) => { fn(); n += 1; console.log(`ok  ${name}`); };
const isFile = (p) => fs.existsSync(path.join(docs, p)) && fs.statSync(path.join(docs, p)).isFile();
// The way GitHub Pages finds a page. A folder wins over a .html file of the same name, so that pair would hide the page
const exists = (href) => {
  const p = decodeURI(href.split('#')[0]).replace(site.live ? '' : '/lsdivisionevents', '').slice(1);
  if (isFile(p)) return true;
  return fs.existsSync(path.join(docs, p)) ? isFile(path.join(p, 'index.html')) : isFile(`${p}.html`);
};

test('every page names the registered business in its footer (his texting approval depends on it)', () => {
  for (const f of real) assert.match(html[f].split('<footer>')[1] || '', /© \d{4} D Reynolds Management INC/, f);
});
test('live: on his domain. Not live: no domain claimed, hidden from search', () => {
  assert.equal(site.domain, 'lsdivisionevents.com');
  assert.equal(fs.existsSync(path.join(docs, 'CNAME')), site.live);
  for (const f of real.filter((x) => x !== '404.html')) assert.equal(html[f].includes('content="noindex"'), !site.live, f);
});
test('every inside link starts in the right place', () => {
  for (const f of files) for (const [, href] of html[f].matchAll(/(?:href|src)="(\/[^"]*)"/g)) assert.equal(href.startsWith('/lsdivisionevents/'), !site.live, `${f}: ${href}`);
});
test('every link and picture on the site exists', () => {
  for (const f of files) for (const [, href] of html[f].matchAll(/(?:href|src)="(\/[^"]*)"/g)) assert.ok(exists(href), `${f}: ${href}`);
});
test('every outside link is a whole address', () => {
  for (const f of real) for (const [, href] of html[f].matchAll(/href="([^"]*)"/g)) assert.match(href, /^(\/|#|https?:\/\/[\w.-]+\.\w+)/, `${f}: "${href}"`);
});
test('every address of the old site still answers', () => {
  const was = ['', 'getting-started', 'scripts-videos', 'storage-contact-information', 'welcome', 'test', 'key-events', 'key-events-meetings-gck', 'new-events', 'new-events-1', 'workshops', 'pricing-services', 'scripts-videos-audios', 'new-page-2', 'new-page-3', 's/wellness_mats_buying_guide.pdf', 'key-events/2026/11/2/key-events-mall-meeting-n6ah8', 'key-events-meetings-gck/2027/1/5/key-events-meeting-shift-picking-live-attendance'];
  for (const p of was) assert.ok(exists(`/${p}`), p);
  for (const to of Object.values(site.moved)) assert.ok(exists(to), to);
});
test('nothing loads from Squarespace, so his old plan can end', () => {
  for (const f of files) assert.doesNotMatch(html[f], /squarespace|sqspcdn/i, f);
});
test("nothing of Rising Sun's", () => {
  for (const f of files) assert.doesNotMatch(html[f], /rising ?sun|\bRSD\b/i, f);
});
test('every picture has words for people who can\'t see it', () => {
  for (const f of real) for (const [tag] of html[f].matchAll(/<img[^>]*>/g)) assert.match(tag, /alt="[^"]+"/, `${f}: ${tag}`);
});
test('meeting times are Central, summer and winter', () => {
  assert.ok(html['key-events/index.html'].includes('data-end="2027-01-04T23:00:00.000Z"'));
  assert.ok(html['key-events-meetings-gck/index.html'].includes('data-end="2027-05-11T22:00:00.000Z"'));
});
test('dates.json gives Jarvis every meeting, and never its body', () => {
  const dates = JSON.parse(fs.readFileSync(path.join(docs, 'dates.json'), 'utf8'));
  assert.equal(dates.length, JSON.parse(fs.readFileSync(path.join(root, 'src/events.json'), 'utf8')).length);
  for (const d of dates) {
    assert.deepEqual(Object.keys(d), ['url', 'title', 'start', 'end', 'where']);
    assert.ok(site.eventLists[d.url.split('/')[1]], d.url);
    for (const t of [d.start, d.end]) assert.match(t, /^\d{4}-\d\d-\d\dT\d\d:\d\d$/, d.url);
    assert.doesNotMatch(JSON.stringify(d), /zoom\.us|passcode|password|pwd=/i, d.url);
  }
});
test("the menu is his: same words, same order", () => {
  assert.deepEqual(site.nav.map(([label]) => label), ['Important Dates', 'Getting Started', 'Scripts + Videos', 'Service & Sales Events', 'Documents + Resources', 'Storage & Contact Information', 'Workshop Videos', 'Mall Program']);
});
test('no picture or recording is left on Squarespace', () => {
  for (const f of ['audio/expert-greeting-experience.mp3', 'audio/sales-event-verbiage.mp3', 'img/price-binder-qr.png']) assert.ok(isFile(f), f);
});
console.log(`${n} passed`);
