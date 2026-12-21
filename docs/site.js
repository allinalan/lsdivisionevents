{
  // Menu on a phone
  const btn = document.querySelector('.top button');
  const menu = document.getElementById('menu');
  btn.addEventListener('click', () => {
    btn.setAttribute('aria-expanded', String(menu.classList.toggle('open')));
  });

  // A date that is over drops off by itself; the home page shows the next few
  for (const list of document.querySelectorAll('.dates')) {
    const left = [...list.children].filter((li) => {
      const over = new Date(li.dataset.end) < new Date();
      if (over) li.remove();
      return !over;
    });
    left.slice(Number(list.dataset.max) || left.length).forEach((li) => li.remove());
    list.nextElementSibling.hidden = left.length > 0;
  }

  // Find a script or video
  const q = document.getElementById('q');
  if (q) {
    q.closest('.find').hidden = false;
    const scope = q.closest('.page') || document;
    q.addEventListener('input', () => {
      const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
      let shown = 0;
      for (const sec of scope.querySelectorAll('.list')) {
        const items = [...sec.querySelectorAll('.rows > li')];
        let head = null;
        let inGroup = 0;
        let inSection = 0;
        const close = () => { if (head) head.hidden = !inGroup; };
        for (const li of items) {
          if (li.classList.contains('group')) { close(); head = li; inGroup = 0; continue; }
          const text = `${li.textContent} ${head ? head.textContent : ''} ${sec.querySelector('h2').textContent}`.toLowerCase();
          li.hidden = !words.every((w) => text.includes(w));
          if (!li.hidden) { inGroup += 1; inSection += 1; }
        }
        close();
        sec.hidden = !inSection;
        shown += inSection;
      }
      document.getElementById('none').hidden = shown > 0;
    });
  }

  // The preview holds every page in one document: show the one in the address
  const pages = [...document.querySelectorAll('.page')];
  if (pages.length) {
    const show = () => {
      const id = location.hash.slice(1);
      const on = pages.find((p) => p.id === id) || pages[0];
      pages.forEach((p) => { p.hidden = p !== on; });
      menu.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
      menu.querySelectorAll('a').forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === `#${on.id}`));
      scrollTo(0, 0);
    };
    addEventListener('hashchange', show);
    show();
  }
}
