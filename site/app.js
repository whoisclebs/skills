// Everything here is an extra: without JavaScript the pages show every skill and all the commands.
const all = (selector, from = document) => [...from.querySelectorAll(selector)];

const field = document.querySelector('.search input');
if (field) {
  const empty = document.querySelector('.empty p');
  const fold = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const groups = all('[data-group]').map((group) => ({
    group,
    items: all('[data-item]', group).map((item) => {
      const parts = all('[data-part]', item).map((part) => ({ part, text: fold(`${part.textContent} ${part.dataset.part}`) }));
      const own = fold([group, item].map((element) => element.querySelector('h3, h4').textContent).join(' ') + ` ${item.querySelector('p').textContent} ${item.dataset.item}`);
      return { item, parts, own };
    }),
  }));

  function apply() {
    const words = fold(field.value).split(/\s+/).filter(Boolean);
    const found = (text) => words.every((word) => text.includes(word));
    for (const { group, items } of groups) {
      for (const { item, parts, own } of items) {
        // A skill found only by one of its commands says which.
        const direct = found(own);
        for (const { part, text } of parts) part.hidden = direct || !found(text);
        item.hidden = !direct && parts.every(({ part }) => part.hidden);
      }
      group.hidden = items.every(({ item }) => item.hidden);
    }
    empty.hidden = groups.some(({ group }) => !group.hidden);
    document.querySelector('.topics')?.toggleAttribute('hidden', words.length > 0);
  }
  field.addEventListener('input', apply);
  // The browser may bring the search back with the page.
  addEventListener('pageshow', apply);
  document.querySelector('[data-reset]').addEventListener('click', () => {
    field.value = '';
    apply();
    field.focus();
  });
}

if (document.querySelector('[data-client]')) {
  // The client chosen in one skill is kept in the others.
  const choose = (client) => {
    for (const button of all('[data-client]')) button.setAttribute('aria-pressed', String(button.dataset.client === client));
    for (const route of all('[data-route]')) route.toggleAttribute('data-on', route.dataset.route === client);
  };
  for (const button of all('[data-client]')) {
    button.addEventListener('click', () => {
      choose(button.dataset.client);
      try { localStorage.setItem('skills.client', button.dataset.client); } catch { /* Storage may be blocked: the choice lasts for this page. */ }
    });
  }
  let saved;
  try { saved = localStorage.getItem('skills.client'); } catch { /* Same as above. */ }
  if (all('[data-client]').some((button) => button.dataset.client === saved)) choose(saved);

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
