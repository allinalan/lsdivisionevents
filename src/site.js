// The phone menu, the sliding photos, the audio players, and taking meetings off a list once they're over.
const all = (sel, el = document) => [...el.querySelectorAll(sel)];

const overlay = document.querySelector('.overlay');
const opener = document.querySelector('.phone .open');
function menu(open) {
  overlay.hidden = !open;
  opener.setAttribute('aria-expanded', open);
  document.documentElement.style.overflow = open ? 'hidden' : '';
  (open ? overlay.querySelector('.close') : opener).focus();
}
opener.addEventListener('click', () => menu(true));
overlay.addEventListener('click', (e) => { if (!e.target.closest('nav') || e.target.closest('a')) menu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !overlay.hidden) menu(false); });

all('.event').forEach((el) => { el.hidden = new Date(el.dataset.end) < new Date(); });

all('.strip').forEach((strip) => {
  const reel = strip.querySelector('.reel');
  const shots = all('img', reel);
  let at = 0;
  let timer;
  function show(i) {
    at = (i + shots.length) % shots.length;
    const middle = shots[at].offsetLeft - (strip.clientWidth - shots[at].offsetWidth) / 2;
    reel.style.transform = `translateX(${-Math.max(0, Math.min(middle, reel.offsetWidth - strip.clientWidth))}px)`;
  }
  function run() {
    clearInterval(timer);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(() => show(at + 1), 3600);
  }
  strip.querySelector('.back').addEventListener('click', () => { show(at - 1); run(); });
  strip.querySelector('.next').addEventListener('click', () => { show(at + 1); run(); });
  addEventListener('resize', () => show(at));
  run();
});

// Booth photos open full size on a dark screen
all('.grid').forEach((grid) => {
  const shots = all('.enlarge img', grid);
  if (!shots.length) return;
  const box = document.createElement('dialog');
  box.className = 'lightbox';
  box.setAttribute('aria-label', 'Photos');
  box.innerHTML = '<button type="button" class="shut" aria-label="Close"></button><button type="button" class="back" aria-label="Previous photo"></button><img alt=""><button type="button" class="next" aria-label="Next photo"></button>';
  document.body.append(box);
  let at = 0;
  const show = (i) => {
    at = (i + shots.length) % shots.length;
    Object.assign(box.querySelector('img'), { src: shots[at].src, alt: shots[at].alt });
  };
  shots.forEach((img, i) => img.parentElement.addEventListener('click', () => { show(i); box.showModal(); }));
  box.addEventListener('click', (e) => {
    if (e.target.matches('.back')) show(at - 1);
    else if (e.target.matches('.next')) show(at + 1);
    else if (!e.target.matches('img')) box.close();
  });
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(at - 1);
    if (e.key === 'ArrowRight') show(at + 1);
  });
});

const time = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
all('.audio').forEach((box) => {
  const sound = box.querySelector('audio');
  const button = box.querySelector('button');
  const track = box.querySelector('.track');
  const name = button.getAttribute('aria-label').slice(5);
  button.addEventListener('click', () => (sound.paused ? sound.play() : sound.pause()));
  track.addEventListener('click', (e) => {
    if (sound.duration) sound.currentTime = (e.clientX - track.getBoundingClientRect().left) / track.clientWidth * sound.duration;
  });
  const state = () => {
    box.classList.toggle('playing', !sound.paused);
    button.setAttribute('aria-label', `${sound.paused ? 'Play' : 'Pause'} ${name}`);
    if (!sound.paused) all('audio').forEach((other) => { if (other !== sound) other.pause(); });
  };
  sound.addEventListener('play', state);
  sound.addEventListener('pause', state);
  sound.addEventListener('timeupdate', () => {
    box.querySelector('time').textContent = time(sound.currentTime);
    box.querySelector('.played').style.width = `${sound.currentTime / sound.duration * 100}%`;
  });
});

// The private preview holds every page in one document
const views = all('body > main[id]');
if (views.length) {
  const show = () => {
    const id = location.hash.slice(1) || 'home';
    views.forEach((el) => { el.hidden = el.id !== id; });
    scrollTo(0, 0);
    dispatchEvent(new Event('resize'));
  };
  addEventListener('hashchange', show);
  show();
}
