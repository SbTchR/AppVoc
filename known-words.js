// One key per entry keeps independent marks from different tabs intact.
const memory = new Map();

export function knownButton(id, word) {
  const key = 'voc-known-v1/' + id;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'known-button';
  function refresh() {
    let known = memory.get(key);
    if (known === undefined) {
      try { known = localStorage.getItem(key) === '1'; } catch {}
    }
    button.setAttribute('aria-pressed', String(known));
    button.setAttribute('aria-label', 'Je connais ' + word);
    button.textContent = known ? '★ Connu' : '☆ Je connais';
  }
  button.onclick = event => {
    event.stopPropagation();
    const next = button.getAttribute('aria-pressed') !== 'true';
    try {
      if (next) localStorage.setItem(key, '1');
      else localStorage.removeItem(key);
      memory.delete(key);
    } catch {
      memory.set(key, next);
    }
    refresh();
  };
  refresh();
  return button;
}
