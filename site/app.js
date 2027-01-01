// Everything here is an extra: without JavaScript the page lists every skill with all its commands.
const root = document.documentElement;
const all = (selector, from = document) => [...from.querySelectorAll(selector)];

// Theme
const toggle = document.querySelector('[data-theme-toggle]');
function paint() {
  const dark = root.dataset.theme === 'dark';
  toggle.setAttribute('aria-pressed', String(dark));
  document.querySelector('meta[name="theme-color"]').content = dark ? '#191824' : '#fff9ed';
}
toggle.addEventListener('click', () => {
  const dark = root.dataset.theme !== 'dark';
  if (dark) root.dataset.theme = 'dark';
  else delete root.dataset.theme;
  paint();
  try {
    localStorage.setItem('whoisclebs.theme', dark ? 'dark' : 'light');
  } catch {
    // Without storage the choice lasts until the next page load.
  }
});
paint();

// Menu: the browser traps the focus, closes on Esc and gives the focus back.
const menu = document.getElementById('menu');
document.querySelector('[data-menu-open]').addEventListener('click', () => menu.showModal());
document.querySelector('[data-menu-close]').addEventListener('click', () => menu.close());
menu.addEventListener('click', (event) => {
  if (event.target === menu || event.target.closest('a')) menu.close();
});

const field = document.querySelector('.search input');
if (field) {
  // Search and topics
  const items = all('[data-item]');
  const topics = all('[data-topic-filter]');
  const empty = document.querySelector('.empty p');
  let topic = '';
  const fold = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

  function apply() {
    const words = fold(field.value).split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const item of items) {
      const text = fold(item.textContent);
      item.hidden = Boolean(topic && item.dataset.topic !== topic) || !words.every((word) => text.includes(word));
      if (!item.hidden) shown += 1;
    }
    empty.hidden = shown > 0;
    for (const button of topics) button.setAttribute('aria-pressed', String(button.dataset.topicFilter === topic));
  }
  field.addEventListener('input', apply);
  for (const button of topics) {
    button.addEventListener('click', () => {
      topic = button.dataset.topicFilter;
      apply();
    });
  }
  document.querySelector('[data-reset]').addEventListener('click', () => {
    field.value = '';
    topic = '';
    apply();
    field.focus();
  });
}

if (document.querySelector('[data-client]')) {
  // The client chosen in one skill is kept in the others.
  for (const button of all('[data-client]')) {
    button.addEventListener('click', () => {
      const top = button.getBoundingClientRect().top;
      const { client } = button.dataset;
      for (const other of all('[data-client]')) other.setAttribute('aria-pressed', String(other.dataset.client === client));
      for (const route of all('[data-route]')) route.toggleAttribute('data-on', route.dataset.route === client);
      // Open skills above may change height: keep the button under the pointer.
      scrollBy({ top: button.getBoundingClientRect().top - top, behavior: 'instant' });
    });
  }

  // Copy
  const toast = document.querySelector('.toast');
  let timer;
  for (const button of all('[data-copy]')) {
    button.addEventListener('click', async () => {
      let done = true;
      try {
        await navigator.clipboard.writeText(button.closest('.command').querySelector('code').textContent);
      } catch {
        done = false;
      }
      button.toggleAttribute('data-done', done);
      toast.textContent = done ? toast.dataset.copied : toast.dataset.failed;
      clearTimeout(timer);
      timer = setTimeout(() => {
        toast.textContent = '';
        for (const other of all('[data-done]')) other.removeAttribute('data-done');
      }, 2200);
    });
  }
}

if (document.querySelector('.skill')) {
  // A link such as /#draft-commit opens that skill; without one, the first is open.
  function openFromHash() {
    const skill = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!skill?.matches('.skill')) return false;
    skill.open = true;
    skill.scrollIntoView({ block: 'start' });
    return true;
  }
  addEventListener('hashchange', openFromHash);
  if (!openFromHash()) document.querySelector('.skill').open = true;
}
