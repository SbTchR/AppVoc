// One key per entry keeps independent marks from different tabs intact.
const memory = new Map();
const controls = new WeakMap();

export function knownButton(id, word) {
  const key = 'voc-known-v1/' + id;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'known-button';
  function refresh(target) {
    let known = memory.get(key);
    if (known === undefined) {
      try { known = localStorage.getItem(key) === '1'; } catch {}
    }
    target.setAttribute('aria-pressed', String(Boolean(known)));
    target.setAttribute('aria-label', 'Je connais ' + word.german);
    target.textContent = known ? '★ Connu' : '☆ Je connais';
  }
  button.onclick = event => {
    event.stopPropagation();
    const next = event.currentTarget.getAttribute('aria-pressed') !== 'true';
    try {
      if (next) localStorage.setItem(key, '1');
      else localStorage.removeItem(key);
      memory.delete(key);
    } catch {
      memory.set(key, next);
    }
    refresh(button);
    if (event.currentTarget !== button) refresh(event.currentTarget);
  };
  controls.set(word, { toggle: button.onclick, refresh });
  refresh(button);
  return button;
}

export function bindReviewMark(word, button) {
  const control = controls.get(word);
  button.hidden = !control;
  button.onclick = control?.toggle ?? null;
  control?.refresh(button);
}
