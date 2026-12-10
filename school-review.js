import { searchKey } from './answers.js';

const PREFERENCES_KEY = 'voc-app-school-preferences-v1';
const REVISION_MODES = {
  VP: { white: 'active', grey: 'active', blue1: 'passive', blue2: 'passive' },
  VG2: { white: 'active', grey: 'passive', blue2: 'passive' },
  VG1: { white: 'active', grey: 'passive' },
};

function readPreferences() {
  try {
    return JSON.parse(localStorage.getItem(PREFERENCES_KEY)) || {};
  } catch {
    return {};
  }
}

function wordChoice(word, mode) {
  const label = document.createElement('label');
  label.className = `school-word school-word--${mode}`;

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.value = String(word.row);

  const pair = document.createElement('span');
  pair.className = 'school-word-pair';
  const german = document.createElement('strong');
  german.lang = 'de';
  german.textContent = word.german;
  const french = document.createElement('span');
  french.textContent = word.french;
  pair.append(german, french);

  const badge = document.createElement('span');
  badge.className = 'school-word-mode';
  badge.textContent = mode === 'active' ? 'Actif' : 'Passif';
  label.append(checkbox, pair, badge);

  return { word, mode, label, checkbox, searchText: searchKey(`${word.german} ${word.french}`) };
}

export async function initSchoolReview(startReview) {
  const schoolPath = document.getElementById('school-path');
  const freePath = document.getElementById('free-path');
  const schoolButton = document.getElementById('path-school');
  const freeButton = document.getElementById('path-free');
  const status = document.getElementById('school-status');
  const year = document.getElementById('school-year');
  const profile = document.getElementById('school-profile');
  const chapter = document.getElementById('school-chapter');
  const part = document.getElementById('school-part');
  const partField = document.getElementById('school-part-field');
  const partNote = document.getElementById('school-part-note');
  const picker = document.getElementById('school-picker');
  const search = document.getElementById('school-search');
  const searchStatus = document.getElementById('school-search-status');
  const words = document.getElementById('school-words');
  const pending = document.getElementById('school-pending');
  const count = document.getElementById('school-count');
  const start = document.getElementById('school-start');
  const clear = document.getElementById('school-clear');

  function showSchoolPath(show) {
    schoolPath.hidden = !show;
    freePath.hidden = show;
    schoolButton.setAttribute('aria-pressed', show);
    freeButton.setAttribute('aria-pressed', !show);
  }

  schoolButton.addEventListener('click', () => showSchoolPath(true));
  freeButton.addEventListener('click', () => showSchoolPath(false));

  let curriculum;
  try {
    const response = await fetch('./genial-klick.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error('Chapitre indisponible');
    curriculum = await response.json();
    if (!curriculum?.chapters || !curriculum.parts) throw new Error('Listes de chapitres invalides');
  } catch {
    status.textContent = 'Les chapitres sont indisponibles. Recharge la page pour réessayer ou ouvre « Autres listes ».';
    return;
  }
  const { chapters, parts } = curriculum;
  let chapterRows;
  let partRanges = [];
  let choices = [];

  function savePreferences() {
    try {
      localStorage.setItem(PREFERENCES_KEY, JSON.stringify({
        year: year.value,
        profile: profile.value,
        chapter: chapter.value,
        part: part.value,
      }));
    } catch { /* La révision fonctionne aussi sans stockage. */ }
  }

  function updateSelection() {
    const selectedCount = choices.filter(({ checkbox }) => checkbox.checked).length;
    const plural = selectedCount > 1 ? 's' : '';
    count.textContent = `${selectedCount} mot${plural} coché${plural}`;
    start.disabled = selectedCount === 0;
    clear.disabled = selectedCount === 0;
  }

  function filterWords() {
    const query = searchKey(search.value.trim());
    let visible = 0;
    for (const choice of choices) {
      choice.label.hidden = !choice.searchText.includes(query);
      if (!choice.label.hidden) visible++;
    }
    searchStatus.textContent = query && !visible ? 'Aucun mot trouvé.' : '';
  }

  function renderWords() {
    const showPicker = Boolean(chapterRows && part.value);
    picker.hidden = !showPicker;
    words.replaceChildren();
    search.value = '';
    searchStatus.textContent = '';
    pending.textContent = '';
    choices = [];
    if (showPicker) {
      const range = partRanges[Number(part.value) - 1];
      const rows = range
        ? chapterRows.filter(({ row }) => row >= range[0] && row <= range[1])
        : chapterRows;
      const modes = REVISION_MODES[profile.value];
      const fragment = document.createDocumentFragment();
      for (const word of rows) {
        const mode = modes[word.category];
        if (mode) {
          const choice = wordChoice(word, mode);
          choices.push(choice);
          fragment.append(choice.label);
        }
      }
      if (!choices.length) fragment.append('Aucun mot confirmé pour cette partie.');
      words.append(fragment);
      const unconfirmed = rows.filter(({ category }) => category === null).length;
      if (unconfirmed) {
        pending.textContent = unconfirmed === 1
          ? 'Une entrée reste à vérifier.'
          : `${unconfirmed} entrées restent à vérifier.`;
      }
    }
    updateSelection();
    savePreferences();
  }

  function renderParts(preferredPart = '') {
    chapterRows = profile.value && chapters[year.value]?.[chapter.value];
    const key = `${year.value}/${profile.value}/${chapter.value}`;
    partRanges = chapterRows ? (parts[key] ?? []) : [];
    partField.hidden = partRanges.length === 0;
    partNote.textContent = key === '10H/VP/1'
      ? 'La partie 3 reste à confirmer. Tous les mots de ton profil sont accessibles dans « Chapitre entier / TA ».'
      : '';

    part.replaceChildren(
      new Option('Choisir une partie', ''),
      ...partRanges.map((_, index) => new Option(`Partie ${index + 1}`, String(index + 1))),
      new Option('Chapitre entier / TA', 'all'),
    );
    if (chapterRows) {
      part.value = partRanges.length ? preferredPart : 'all';
      if (part.selectedIndex < 0) part.value = '';
    }
    renderWords();
  }

  function renderChapters(preferredChapter = '', preferredPart = '') {
    const available = chapters[year.value] || {};
    profile.disabled = !year.value;
    chapter.disabled = !year.value || !profile.value;
    chapter.replaceChildren(
      new Option('Choisir un chapitre', ''),
      ...Object.keys(available).map((number) => new Option(`Kapitel ${number}`, number)),
    );
    chapter.value = Object.hasOwn(available, preferredChapter) ? preferredChapter : '';
    renderParts(preferredPart);
  }

  year.addEventListener('change', () => {
    if (!year.value) profile.value = '';
    renderChapters();
  });
  profile.addEventListener('change', () => renderChapters(chapter.value));
  chapter.addEventListener('change', () => renderParts());
  part.addEventListener('change', renderWords);
  search.addEventListener('input', filterWords);
  words.addEventListener('change', updateSelection);
  clear.addEventListener('click', () => {
    for (const { checkbox } of choices) checkbox.checked = false;
    updateSelection();
    choices.find(({ label }) => !label.hidden)?.checkbox.focus();
  });
  start.addEventListener('click', () => {
    const selected = choices.filter(({ checkbox }) => checkbox.checked);
    startReview({
      passiveWords: selected.map(({ word }) => word),
      activeWords: selected.filter(({ mode }) => mode === 'active').map(({ word }) => word),
    }, start);
  });

  const saved = readPreferences();
  year.value = Object.hasOwn(chapters, saved.year) ? saved.year : '';
  profile.value = year.value && Object.hasOwn(REVISION_MODES, saved.profile) ? saved.profile : '';
  year.disabled = false;
  renderChapters(saved.chapter, saved.part);
  status.hidden = true;
}
