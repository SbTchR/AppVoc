import { matchesFrenchAnswer, normalizeAnswer, frenchPuzzle } from './answers.js';
import { bindReviewMark, knownButton } from './known-words.js';
import { celebrate, signalSuccess } from './success.js';
import { initSchoolReview } from './school-review.js';

// Clés de stockage
const STORAGE_KEY = 'voc-app-lists-v2';
const NOTES_KEY = 'voc-app-notes-v1';

// Liste par défaut
const defaultWords = [
  { french: "l'école", german: "die Schule" },
  { french: "les écoles", german: "die Schulen" },
  { french: "nouveau-elle", german: "neu" },
  { french: "le maître, le professeur, l'enseignant", german: "der Lehrer" },
  { french: "les maîtres, les professeurs, les enseignants", german: "die Lehrer" },
  { french: "la maîtresse, la professeur, l'enseignante", german: "die Lehrerin" },
  { french: "les maîtresses, les professeurs, les enseignantes", german: "die Lehrerinnen" },
  { french: "l'élève", german: "der Schüler" },
  { french: "les élèves", german: "die Schüler" },
  { french: "l'élève", german: "die Schülerin" },
  { french: "les élèves (filles)", german: "die Schülerinnen" },
  { french: "Quelle est ta matière préférée ?", german: "Was ist dein Lieblingsfach?" },
  { french: "Comment peut-on dire cela en allemand ?", german: "Wie kann man das auf Deutsch sagen?" },
  { french: "Je ne comprends pas.", german: "Ich verstehe das nicht." },
  { french: "Pouvez-vous répéter, s'il vous plaît?", german: "Können Sie das bitte wiederholen?" },
  { french: "Qui est-ce ?", german: "Wer ist das ?" },
  { french: "Qu'est-ce que c'est ?", german: "Was ist das?" },
  { french: "Pas des problème !", german: "Kein Problem." },
  { french: "Puis-je aller aux toilettes ?", german: "Darf ich auf die Toilette?" },
  { french: "Quand... ?", german: "Wann…?" },
  { french: "C'est quand la récréation ?", german: "Wann ist Pause?" },
  { french: "Combien (de)... ?", german: "Wie viele...?" },
  { french: "Combien d'heures as-tu le lundi ?", german: "Wie viele Stunden hast du am Montag?" },
  { french: "Quelles langues parles-tu ?", german: "Welche Sprachen sprichst du?" },
  { french: "Je parle...", german: "Ich spreche..." },
  { french: "As-tu un animal domestique ?", german: "Hast du ein Haustier?" },
  { french: "Oui, j'ai un chien", german: "Ja, ich habe einen Hund" },
  { french: "Non, je n'en ai pas.", german: "Nein, ich habe kein Haustier." },
  { french: "les loisirs", german: "die Freizeit" },
  { french: "le hobby, le passe-temps", german: "das Hobby" },
  { french: "les hobbys, les passes-temps", german: "die Hobbys" },
  { french: "Quel est ton passe-temps ?", german: "Was ist dein Hobby?" },
  { french: "lire", german: "lesen" },
  { french: "il lit", german: "er liest" },
  { french: "dessiner", german: "zeichnen" },
  { french: "il dessine", german: "er zeichnet" },
  { french: "nager", german: "schwimmen" },
  { french: "il nage", german: "er schwimmt" },
  { french: "faire du cheval", german: "reiten" },
  { french: "il fait du cheval", german: "er reitet" },
  { french: "rencontrer des amis", german: "Freunde treffen" },
  { french: "il rencontre des amis", german: "er trifft Freunde" },
  { french: "jouer du piano", german: "Klavier spielen" },
  { french: "il joue du piano", german: "er spielt Klavier" },
  { french: "écouter de la musique", german: "Musik hören" },
  { french: "il écoute de la musique", german: "er hört Musik" },
  { french: "Quel est ton passe-temps préféré ?", german: "Was ist dein Lieblingshobby?" },
  { french: "la semaine", german: "die Woche" },
  { french: "les semaines", german: "die Wochen" },
  { french: "lundi", german: "Montag" },
  { french: "mardi", german: "Dienstag" },
  { french: "mercredi", german: "Mittwoch" },
  { french: "jeudi", german: "Donnerstag" },
  { french: "vendredi", german: "Freitag" },
  { french: "samedi", german: "Samstag" },
  { french: "dimanche", german: "Sonntag" },
  { french: "Je joue au tennis le lundi.", german: "Am Montag spiele ich Tennis." },
  { french: "le week-end", german: "das Wochenende" },
  { french: "les week-ends", german: "die Wochenenden" },
  { french: "Quand as-tu du temps ?", german: "Wann hast du Zeit?" },
  { french: "Le week-end.", german: "Am Wochenende." },
  { french: "Le mardi.", german: "Am Dienstag." },
  { french: "L'après-midi.", german: "Am Nachmittag." },
  { french: "la classe", german: "die Klasse" },
  { french: "les classes", german: "die Klassen" },
  { french: "l'emploi du temps", german: "der Stundenplan" },
  { french: "les emplois du temps", german: "die Stundenpläne" },
  { french: "la matière, la branche", german: "das Fach" },
  { french: "la matière, la branche", german: "die Fächer" },
  { french: "la salle scolaire, la pièce", german: "der Raum" },
  { french: "les salles scolaires, les pièces", german: "die Räume" },
  { french: "la salle de classe", german: "das Klassenzimmer" },
  { french: "les salles de classe", german: "die Klassenzimmer" },
  { french: "la salle des professeurs", german: "das Lehrerzimmer" },
  { french: "les toilettes, les WC", german: "die Toiletten" },
  { french: "la piscine", german: "das Schwimmbad" },
  { french: "les piscines", german: "die Schwimmbäder" },
  { french: "la bibliothèque", german: "die Bibliothek" },
  { french: "les bibliothèques", german: "die Bibliotheken" },
  { french: "la cour de récréation", german: "der Pausenhof" },
  { french: "les cours de récréation", german: "die Pausenhöfe" },
  { french: "la cantine scolaire", german: "die Schulkantine" },
  { french: "les sciences naturelles", german: "die Naturwissenschaften" },
  { french: "enseigner", german: "unterrichten" },
  { french: "il enseigne", german: "er unterrichtet" },
  { french: "la salle de travaux manuels, l'atelier", german: "der Werkraum" },
  { french: "les salles de travaux manuels, les ateliers", german: "die Werkräume" },
  { french: "la salle informatique", german: "der Computerraum" },
  { french: "les salles informatiques", german: "die Computerräume" },
  { french: "la salle de biologie", german: "der Biologieraum" },
  { french: "les salles de biologie", german: "die Biologieräume" },
  { french: "la salle d'arts visuels", german: "der Kunstraum" },
  { french: "les salles d'arts visuels", german: "die Kunsträume" },
  { french: "la salle de gym", german: "die Turnhalle" },
  { french: "les salle de gym", german: "die Turnhallen" },
  { french: "le bureau", german: "das Büro" },
  { french: "les bureaux", german: "die Büros" },
  { french: "Où est la salle de biologie ?", german: "Wo ist der Biologieraum?" },
  { french: "Au rez-de-chaussée.", german: "Im Erdgeschoss." },
  { french: "Au premier étage.", german: "Im ersten Stock." },
  { french: "Au deuxième étage.", german: "Im zweiten Stock." },
  { french: "le cuisinier", german: "der Koch" },
  { french: "les cuisiniers", german: "die Köche" },
  { french: "la cuisinière", german: "die Köchin" },
  { french: "les cuisinières", german: "die Köchinnen" },
  { french: "le directeur", german: "der Direktor" },
  { french: "les directeurs", german: "die Direktoren" },
  { french: "la directrice", german: "die Direktorin" },
  { french: "les directrices", german: "die Direktorinnen" },
  { french: "le secrétaire", german: "der Sekretär" },
  { french: "les secrétaires", german: "die Sekretäre" },
  { french: "la secrétaire", german: "die Sekretärin" },
  { french: "les secrétaires (femmes)", german: "die Sekretärinnen" },
  { french: "le concierge", german: "der Hauswart" },
  { french: "les concierges", german: "die Hauswarte" },
  { french: "la concierge", german: "die Hauswärterin" },
  { french: "les concierges (femmes)", german: "die Hauswärterinnen" }
];

const defaultList = { id: 'default-9h-voc1', name: '9H - Voc 1', folder: '9H', words: defaultWords };

// État
let lists = [];
let wordNotes = {};
let currentListId = defaultList.id;
let currentFolderFilter = 'all';
let selectionState = new Map();

let passiveWords = [];
let activeWords = [];
let passiveQueue = [];
let activeQueue = [];
let passiveResults = [];
let activeResults = [];
let passiveErrorThisRound = false;
let activeErrorThisRound = false;
let currentIndex = 0;
let phase = 'idle';
let targetSanitized = '';
let userLetterInput = '';
let letterStack = [];
let startTime = 0;
let sessionStartButton;
let currentColorMode = null;
let colorPaletteEnabled = false;

// DOM
const folderFilter = document.getElementById('folder-filter');
const listSelector = document.getElementById('list-selector');
const listMeta = document.getElementById('list-meta');
const wordSelection = document.getElementById('word-selection');
const addWordsButton = document.getElementById('add-words');
const quickMode = document.getElementById('quick-mode');
const QUICK_PICK_SIZE = 10;
const startButton = document.getElementById('start-learning');
const clearSelectionButton = document.getElementById('clear-selection');
const toggleColorsButton = document.getElementById('toggle-colors');
const globalTags = document.getElementById('global-tags');
const selectionCounter = document.getElementById('selection-counter');
const selectionCard = document.getElementById('selection-card');

const passiveScreen = document.getElementById('passive-screen');
const activeScreen = document.getElementById('active-screen');
const finalScreen = document.getElementById('final-screen');
const germanWordEl = document.getElementById('german-word');
const passiveAnswer = document.getElementById('passive-answer');
const passivePrompt = document.getElementById('passive-prompt');
const passiveKeyboard = document.getElementById('passive-keyboard');
const passiveSubmit = document.getElementById('validate-passive');
const passiveFeedback = document.getElementById('passive-feedback');
const passiveSuccess = document.getElementById('passive-success');
const passiveNext = document.getElementById('passive-next');
const passiveKnown = document.getElementById('passive-known');
let passiveCorrectionTimer;
const passiveProgress = document.getElementById('passive-progress');
const passiveDots = document.getElementById('passive-dots');
const passiveCount = document.getElementById('passive-count');
const passiveStepLabel = document.getElementById('passive-step-label');

const activeFeedback = document.getElementById('active-feedback');
const letterButtons = document.getElementById('letter-buttons');
const assembledActive = document.getElementById('assembled-active');
const frenchWordEl = document.getElementById('french-word');
const activeProgress = document.getElementById('active-progress');
const activeDots = document.getElementById('active-dots');
const activeCount = document.getElementById('active-count');
const activeStepLabel = document.getElementById('active-step-label');

const timerResult = document.getElementById('timer-result');
const finalMessage = document.getElementById('final-message');
const overlay = document.getElementById('answer-overlay');
const overlaySrc = document.getElementById('overlay-src');
const overlayDst = document.getElementById('overlay-dst');
const overlayCountdown = document.getElementById('overlay-countdown');

let overlayTimeout = null;
let overlayInterval = null;
const ERROR_DELAY = 3500;
let inputLocked = false;

// Utilitaires
function safeParse(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function cloneLists(data) {
  return JSON.parse(JSON.stringify(data || []));
}

function ensureDefaultPresence(arr) {
  const hasDefault = arr.find((l) => l.id === defaultList.id);
  return hasDefault ? arr : [defaultList, ...arr];
}

function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

// Chargement / sauvegarde
function loadLists() {
  const cached = safeParse(STORAGE_KEY, []);
  lists = ensureDefaultPresence(Array.isArray(cached) ? cached : []);
  saveLists();
}

function saveLists() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lists));
  } catch { /* La révision fonctionne aussi sans stockage. */ }
}

function loadNotes() {
  wordNotes = safeParse(NOTES_KEY, {}) || {};
  Object.keys(wordNotes).forEach((listId) => {
    Object.keys(wordNotes[listId]).forEach((idx) => {
      const val = wordNotes[listId][idx];
      if (typeof val === 'string') {
        wordNotes[listId][idx] = { note: val };
      }
    });
  });
  saveNotes();
}

function saveNotes() {
  try {
    localStorage.setItem(NOTES_KEY, JSON.stringify(wordNotes));
  } catch { /* Les annotations restent disponibles pour cette visite. */ }
}

// Listes distantes (lists.json committé)
async function fetchLocalListsJson() {
  try {
    const res = await fetch('./lists.json', { cache: 'no-store' });
    if (!res.ok) return null;
    const payload = await res.json();
    if (!payload || !Array.isArray(payload.lists)) return null;
    return payload.lists;
  } catch (e) {
    return null;
  }
}

function applyRemoteLists(remoteLists) {
  if (!remoteLists || !remoteLists.length) return false;
  const published = ensureDefaultPresence(cloneLists(remoteLists));
  if (JSON.stringify(lists) === JSON.stringify(published)) return true;
  lists = published;
  saveLists();
  if (!lists.find((l) => l.id === currentListId)) currentListId = lists[0].id;
  cleanupNotes();
  renderFolderFilter();
  renderListSelector();
  renderWordSelection();
  return true;
}

function cleanupNotes() {
  const validIds = new Set(lists.map((l) => l.id));
  Object.keys(wordNotes).forEach((id) => { if (!validIds.has(id)) delete wordNotes[id]; });
  saveNotes();
}

// Overlays
function hideOverlay() {
  if (!overlay) return;
  overlay.classList.add('hidden');
  if (overlaySrc) overlaySrc.textContent = '';
  if (overlayDst) overlayDst.textContent = '';
  overlayCountdown.textContent = '';
  if (overlayTimeout) clearTimeout(overlayTimeout);
  if (overlayInterval) clearInterval(overlayInterval);
  overlayTimeout = null;
  overlayInterval = null;
  inputLocked = false;
}

function showOverlay(src, dst, success, onDone) {
  if (!overlay) { onDone && onDone(); return; }
  hideOverlay();
  inputLocked = true;
  overlay.classList.remove('hidden');
  overlay.style.pointerEvents = 'auto';
  if (overlaySrc) overlaySrc.textContent = src || '';
  if (overlayDst) overlayDst.textContent = dst || '';
  if (overlayDst) overlayDst.style.color = success ? '#16a34a' : '#dc2626';
  let remaining = ERROR_DELAY;
  overlayCountdown.textContent = `${(remaining / 1000).toFixed(1)}s`;
  overlayInterval = setInterval(() => {
    remaining -= 100;
    if (remaining <= 0) return;
    overlayCountdown.textContent = `${(remaining / 1000).toFixed(1)}s`;
  }, 100);
  overlayTimeout = setTimeout(() => {
    hideOverlay();
    if (onDone) onDone();
  }, ERROR_DELAY);
}

// Rendu des listes
function getFolders() {
  const folders = new Set();
  lists.forEach((l) => folders.add(l.folder || 'Sans dossier'));
  return Array.from(folders);
}

function renderFolderFilter() {
  const folders = getFolders();
  folderFilter.innerHTML = '';
  const allOpt = document.createElement('option');
  allOpt.value = 'all';
  allOpt.textContent = 'Tous les dossiers';
  folderFilter.appendChild(allOpt);
  folders.forEach((folder) => {
    const opt = document.createElement('option');
    opt.value = folder;
    opt.textContent = folder;
    folderFilter.appendChild(opt);
  });
  folderFilter.value = currentFolderFilter;
}

function renderListSelector() {
  const visibleLists = lists.filter((l) => currentFolderFilter === 'all' || (l.folder || 'Sans dossier') === currentFolderFilter);
  listSelector.innerHTML = '';
  if (!visibleLists.length) {
    listMeta.textContent = 'Aucune liste dans ce dossier.';
    startButton.disabled = true;
    selectionCounter.textContent = '0 mot(s) sélectionné(s) · min 4';
    wordSelection.innerHTML = '';
    selectionState = new Map();
    return;
  }
  visibleLists.forEach((list) => {
    const option = document.createElement('option');
    option.value = list.id;
    option.textContent = `${list.name} (${list.words.length} mots)`;
    listSelector.appendChild(option);
  });
  if (!visibleLists.find((l) => l.id === currentListId)) {
    currentListId = visibleLists[0].id;
  }
  listSelector.value = currentListId;
  updateListMeta();
}

function updateListMeta() {
  const current = lists.find((l) => l.id === currentListId);
  if (!current) {
    listMeta.textContent = 'Aucune liste dans ce dossier.';
    return;
  }
  const folderLabel = current.folder ? `Dossier : ${current.folder} · ` : '';
  listMeta.textContent = `${folderLabel}${current.words.length} mot(s) disponible(s).`;
}

function renderWordSelection() {
  const list = lists.find((l) => l.id === currentListId);
  if (!list) return;
  selectionState = new Map();
  wordSelection.innerHTML = '';
  list.words.forEach((word, index) => {
    selectionState.set(index, { passive: false, active: false });
    const card = document.createElement('div');
    card.className = 'word-card';
    card.dataset.index = index;
    const text = document.createElement('div');
    text.className = 'word-text';
    const german = document.createElement('div');
    german.className = 'german';
    german.lang = 'de';
    german.textContent = word.german;
    const french = document.createElement('div');
    french.className = 'french';
    french.textContent = word.french;
    text.append(german, french);

    const chipGroup = document.createElement('div');
    chipGroup.className = 'chip-group';

    const passiveChip = document.createElement('button');
    passiveChip.className = 'chip';
    passiveChip.type = 'button';
    passiveChip.textContent = 'FR';
    passiveChip.setAttribute('aria-label', `Allemand vers français : ${word.german}`);
    passiveChip.addEventListener('click', () => toggleSelection(index, 'passive', passiveChip, activeChip));

    const activeChip = document.createElement('button');
    activeChip.className = 'chip';
    activeChip.type = 'button';
    activeChip.textContent = '↔';
    activeChip.setAttribute('aria-label', `Les deux sens : ${word.german}`);
    activeChip.addEventListener('click', () => toggleSelection(index, 'active', passiveChip, activeChip));
    chipGroup.addEventListener('click', (event) => event.stopPropagation());

    chipGroup.appendChild(passiveChip);
    chipGroup.appendChild(activeChip);

    card.appendChild(text);
    card.appendChild(chipGroup);
    card.appendChild(knownButton(list.id + '/' + index, word));
    wordSelection.appendChild(card);

    card.addEventListener('click', () => {
      if (colorPaletteEnabled) {
        if (currentColorMode) applyTag(list.id, index, currentColorMode, card);
        return;
      }
      cycleNote(list.id, index, card);
    });

    applyTag(list.id, index, getStoredTag(list.id, index), card, true);
    applyNoteClasses(list.id, index, card);
    syncSelectionState(index, passiveChip, activeChip);
  });
  updateStartButtonState();
}

// Sélection & marquage
function toggleSelection(index, type, passiveChip, activeChip) {
  const state = selectionState.get(index) || { passive: false, active: false };
  if (type === 'passive') {
    state.passive = !state.passive;
    if (!state.passive) state.active = false;
  } else {
    state.active = !state.active;
    state.passive = state.active ? true : state.passive;
  }
  selectionState.set(index, state);
  syncSelectionState(index, passiveChip, activeChip);
  updateStartButtonState();
}

function syncSelectionState(index, passiveChip, activeChip) {
  const state = selectionState.get(index) || { passive: false, active: false };
  passiveChip.classList.toggle('active', state.passive);
  activeChip.classList.toggle('active', state.active);
  passiveChip.setAttribute('aria-pressed', state.passive);
  activeChip.setAttribute('aria-pressed', state.active);
}

function availableCards() {
  return Array.from(wordSelection.querySelectorAll('.word-card'))
    .filter((card) => !selectionState.get(Number(card.dataset.index)).passive);
}

function addVisibleWords() {
  const both = quickMode.value === 'active';
  availableCards().slice(0, QUICK_PICK_SIZE).forEach((card) => {
    const index = Number(card.dataset.index);
    const state = selectionState.get(index);
    state.passive = true;
    if (both) state.active = true;
    const [passiveChip, activeChip] = card.querySelectorAll('.chip');
    syncSelectionState(index, passiveChip, activeChip);
  });
  updateStartButtonState();
}

function ensureNoteObj(listId, index) {
  wordNotes[listId] = wordNotes[listId] || {};
  if (!wordNotes[listId][index]) wordNotes[listId][index] = {};
  if (typeof wordNotes[listId][index] === 'string') {
    wordNotes[listId][index] = { note: wordNotes[listId][index] };
  }
  return wordNotes[listId][index];
}

function cycleNote(listId, index, card) {
  const entry = ensureNoteObj(listId, index);
  if (entry.note === 'easy') entry.note = 'hard';
  else if (entry.note === 'hard') entry.note = 'skip';
  else if (entry.note === 'skip') entry.note = null;
  else entry.note = 'easy';
  if (!entry.note && !entry.tag) delete wordNotes[listId][index];
  saveNotes();
  if (entry.note === 'skip') {
    if (selectionState.has(index)) {
      selectionState.set(index, { passive: false, active: false });
    }
    const chips = card.querySelectorAll('.chip');
    chips.forEach((chip) => chip.classList.remove('active'));
  }
  applyNoteClasses(listId, index, card);
}

function applyNoteClasses(listId, index, card) {
  const entry = wordNotes[listId] ? wordNotes[listId][index] : null;
  const note = entry ? entry.note : null;
  card.classList.toggle('note-easy', note === 'easy');
  card.classList.toggle('note-hard', note === 'hard');
  card.classList.toggle('note-skip', note === 'skip');
}

const tagColors = {
  blue: '#0ea5e9',
  pink: '#ec4899',
  green: '#22c55e',
  red: '#ef4444',
  black: '#0f172a'
};

function applyTag(listId, index, tag, card, skipSave) {
  const existingEntry = wordNotes[listId] ? wordNotes[listId][index] : null;
  if (tag === null || tag === undefined) tag = existingEntry ? existingEntry.tag || null : null;
  if (tag === 'black') tag = null;
  if (!tag && !existingEntry && skipSave) return;
  const entry = ensureNoteObj(listId, index);
  entry.tag = tag;
  if (!entry.note && !entry.tag) delete wordNotes[listId][index];
  if (!skipSave) saveNotes();
  const text = card.querySelector('.word-text');
  if (text) {
    const color = tag ? tagColors[tag] : null;
    text.style.color = color || 'inherit';
  }
}

function getStoredTag(listId, index) {
  const entry = wordNotes[listId] ? wordNotes[listId][index] : null;
  return entry ? entry.tag || null : null;
}

function updateSelectionCounter() {
  const { passiveCount, activeWords } = getSelectedWords();
  if (passiveCount === 0) {
    selectionCounter.textContent = 'Choisis au moins 4 mots.';
  } else if (passiveCount < 4) {
    selectionCounter.textContent = `${passiveCount} sur 4 mots minimum.`;
  } else {
    selectionCounter.textContent = `${passiveCount} mot${passiveCount > 1 ? 's' : ''} · ${activeWords.length ? `${activeWords.length} dans les deux sens` : 'vers le français'}`;
  }
}

function updateStartButtonState() {
  const { passiveCount } = getSelectedWords();
  startButton.disabled = passiveCount < 4;
  startButton.textContent = passiveCount < 4 ? 'Commencer' : `Réviser ${passiveCount} mots`;
  const count = Math.min(QUICK_PICK_SIZE, availableCards().length);
  addWordsButton.disabled = count === 0;
  addWordsButton.textContent = count === 0 ? 'Aucun mot à ajouter' : `Ajouter ${count} mot${count === 1 ? '' : 's'}`;
  clearSelectionButton.disabled = passiveCount === 0;
  updateSelectionCounter();
}

function setColorMode(tag) {
  currentColorMode = tag;
  if (!globalTags) return;
  const buttons = Array.from(globalTags.querySelectorAll('.tag-dot'));
  buttons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tag === tag);
  });
}

function getSelectedWords() {
  const list = lists.find((l) => l.id === currentListId);
  if (!list) return { passiveWords: [], activeWords: [], passiveCount: 0 };
  const passive = [];
  const active = [];
  selectionState.forEach((state, index) => {
    if (state.passive) passive.push(list.words[index]);
    if (state.active) active.push(list.words[index]);
  });
  return { passiveWords: passive, activeWords: active, passiveCount: passive.length };
}

// Jeu
const alphabetExtended = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzäöüß ';

function buildLetters(word) {
  const raw = word.trim();
  const chars = Array.from(raw);
  const counts = {};
  chars.forEach((c) => { counts[c] = (counts[c] || 0) + 1; });
  const letters = [...chars];
  while (letters.length < chars.length + 3) {
    const intruder = alphabetExtended[Math.floor(Math.random() * alphabetExtended.length)];
    letters.push(intruder);
  }
  return { targetNormalized: normalizeAnswer(raw), letters: shuffle(letters), counts };
}

function updateDots(container, total, current, results) {
  container.innerHTML = '';
  for (let i = 0; i < total; i++) {
    const dot = document.createElement('div');
    dot.className = 'dot';
    if (results && results[i] === true) dot.classList.add('success');
    if (results && results[i] === false) dot.classList.add('error');
    if (i < current) dot.classList.add('done');
    if (i === current) dot.classList.add('current');
    container.appendChild(dot);
  }
}

function updateProgress(progressEl, labelEl, countEl, current, total, phaseLabel) {
  const percent = Math.min(100, Math.round((current / total) * 100));
  progressEl.style.width = `${percent}%`;
  const displayIndex = Math.min(current + 1, total);
  const remaining = Math.max(0, total - current);
  labelEl.textContent = `${phaseLabel} · ${displayIndex} / ${total}`;
  countEl.textContent = `${remaining} restant${remaining > 1 ? 's' : ''}`;
}

function resetGameViews() {
  passiveScreen.style.display = 'none';
  activeScreen.style.display = 'none';
  finalScreen.style.display = 'none';
  selectionCard.style.display = 'block';
  clearTimeout(passiveCorrectionTimer);
  passiveSuccess.hidden = true;
  passiveFeedback.textContent = '';
  activeFeedback.textContent = '';
  passiveAnswer.value = '';
  passiveSubmit.disabled = true;
  letterButtons.innerHTML = '';
  assembledActive.textContent = '';
  letterStack = [];
  userLetterInput = '';
  passiveResults = [];
  activeResults = [];
  passiveErrorThisRound = false;
  activeErrorThisRound = false;
  inputLocked = false;
  hideOverlay();
}

function startReview(selection, originButton) {
  if (!selection.passiveWords.length) return;
  resetGameViews();
  sessionStartButton = originButton;
  passiveWords = selection.passiveWords;
  activeWords = selection.activeWords;
  phase = 'passive';
  passiveQueue = passiveWords;
  passiveResults = new Array(passiveQueue.length).fill(null);
  passiveErrorThisRound = false;
  currentIndex = 0;
  selectionCard.style.display = 'none';
  passiveScreen.style.display = 'block';
  activeScreen.style.display = 'none';
  finalScreen.style.display = 'none';
  startTime = Date.now();
  renderPassiveWord();
  focusPassiveAnswer();
}

function renderPassiveWord() {
  if (currentIndex >= passiveQueue.length) {
    if (passiveErrorThisRound) {
      passiveQueue = passiveWords;
      passiveResults = new Array(passiveQueue.length).fill(null);
      currentIndex = 0;
      passiveErrorThisRound = false;
      return renderPassiveWord();
    } else {
      if (activeWords.length > 0) {
        startActivePhase();
      } else {
        finishSession();
      }
      return;
    }
  }
  const word = passiveQueue[currentIndex];
  clearGroups();
  germanWordEl.textContent = word.german;
  passiveAnswer.value = '';
  passivePrompt.textContent = 'Deux premières lettres';
  passiveKeyboard.hidden = false;
  passiveSubmit.disabled = true;
  updateDots(passiveDots, passiveWords.length, currentIndex, passiveResults);
  updateProgress(passiveProgress, passiveStepLabel, passiveCount, currentIndex, passiveWords.length, 'Allemand → français');
  passiveSuccess.hidden = true;
  passiveFeedback.textContent = '';
}

const groupPanel = document.getElementById('group-panel');
const groupTiles = document.getElementById('group-tiles');
const undoGroup = document.getElementById('undo-group');
let pickedGroups = [];
let puzzle = null;
let typedPrefix = '';

function clearGroups() {
  puzzle = null;
  pickedGroups = [];
  groupPanel.hidden = true;
  groupTiles.replaceChildren();
}

function editPassiveAnswer(key) {
  if (inputLocked) return;
  const current = passiveAnswer.value;
  passiveAnswer.value = key === 'Backspace' ? Array.from(current).slice(0, -1).join('') : current + key;
  showGroups();
}

function showGroups() {
  const focused = document.activeElement;
  const hadGroupFocus = groupPanel.contains(focused);
  clearGroups();
  typedPrefix = passiveAnswer.value;
  const translation = passiveQueue[currentIndex].french;
  puzzle = frenchPuzzle(typedPrefix, translation);
  passiveSubmit.disabled = !typedPrefix.trim() ||
    (puzzle?.validPrefix && puzzle.groups.length > 0 && !matchesFrenchAnswer(typedPrefix, translation));
  const showTiles = Boolean(puzzle?.groups.length);
  passiveKeyboard.hidden = showTiles;
  passivePrompt.textContent = showTiles ? 'Complète la traduction' : 'Deux premières lettres';
  if (!showTiles) {
    if (hadGroupFocus) passiveAnswer.focus({ preventScroll: true });
    return;
  }
  const distractors = shuffle(['gue', 'ire', 'ain', 'our', 'ant', 'ète', 'rès', 'ion', 'ver', 'mar', 'fil', 'son']
    .filter(group => !puzzle.groups.includes(group))).slice(0, 2);
  for (const group of shuffle([...puzzle.groups, ...distractors])) {
    const button = document.createElement('button');
    button.className = 'letter-btn';
    button.textContent = group;
    button.type = 'button';
    button.onclick = () => {
      if (inputLocked) return;
      button.disabled = true;
      pickedGroups.push(button);
      updateGroupAnswer();
      if (pickedGroups.length === puzzle.groups.length) validatePassive();
    };
    groupTiles.append(button);
  }
  undoGroup.textContent = 'Corriger le début';
  groupPanel.hidden = false;
  if (hadGroupFocus || passiveKeyboard.contains(focused)) groupTiles.firstElementChild.focus({ preventScroll: true });
}

function nextPassiveWord() {
  currentIndex++;
  inputLocked = false;
  renderPassiveWord();
  if (phase === 'passive') focusPassiveAnswer();
}

function focusPassiveAnswer() {
  passiveAnswer.focus({ preventScroll: true });
  passiveScreen.scrollIntoView({ block: 'start' });
}

function updateGroupAnswer() {
  const letters = pickedGroups.map(button => button.textContent).join('');
  const rest = Array.from(letters, (letter, i) => (puzzle.separators[i] || '') + letter).join('');
  const assembled = pickedGroups.length ? typedPrefix.trim() + rest : typedPrefix;
  passiveAnswer.value = assembled;
  undoGroup.textContent = pickedGroups.length ? 'Retirer le dernier groupe' : 'Corriger le début';
}

undoGroup.onclick = () => {
  if (inputLocked) return;
  if (!pickedGroups.length) {
    passiveAnswer.value = '';
    showGroups();
    return;
  }
  pickedGroups.pop().disabled = false;
  updateGroupAnswer();
};

function validatePassive() {
  if (phase !== 'passive' || inputLocked || !passiveAnswer.value.trim()) return;
  const word = passiveQueue[currentIndex];
  if (pickedGroups.length && pickedGroups.length < puzzle.groups.length) return;
  if (!pickedGroups.length && passiveSubmit.disabled) return;
  const isCorrect = pickedGroups.length
    ? puzzle.validPrefix && pickedGroups.map(button => button.textContent).join('') === puzzle.groups.join('')
    : matchesFrenchAnswer(passiveAnswer.value, word.french);
  passiveSubmit.disabled = true;
  passiveResults[currentIndex] = isCorrect;
  inputLocked = true;
  clearGroups();
  passiveKeyboard.hidden = true;
  updateDots(passiveDots, passiveWords.length, currentIndex, passiveResults);
  if (isCorrect) {
    passiveNext.querySelector('strong').textContent = '✓ ' + word.french;
    bindReviewMark(word, passiveKnown);
    passiveSuccess.hidden = false;
    passiveNext.focus();
    signalSuccess();
    return;
  }

  passiveErrorThisRound = true;
  passiveFeedback.textContent = 'Correction · ' + word.french;
  passiveCorrectionTimer = setTimeout(nextPassiveWord, ERROR_DELAY);
}

function startActivePhase() {
  phase = 'active';
  activeQueue = activeWords;
  activeResults = new Array(activeQueue.length).fill(null);
  activeErrorThisRound = false;
  currentIndex = 0;
  passiveScreen.style.display = 'none';
  activeScreen.style.display = 'block';
  finalScreen.style.display = 'none';
  renderActiveWord();
  showGameHeading(activeScreen);
}

function renderActiveWord() {
  if (currentIndex >= activeQueue.length) {
    if (activeErrorThisRound) {
      activeQueue = activeWords;
      activeResults = new Array(activeQueue.length).fill(null);
      currentIndex = 0;
      activeErrorThisRound = false;
      userLetterInput = '';
      letterStack = [];
      assembledActive.textContent = 'Assemble la traduction';
      letterButtons.innerHTML = '';
      return renderActiveWord();
    } else {
      finishSession();
      return;
    }
  }
  const word = activeQueue[currentIndex];
  frenchWordEl.textContent = word.french;
  const { targetNormalized, letters, counts } = buildLetters(word.german);
  targetSanitized = targetNormalized;
  userLetterInput = '';
  letterStack = [];
  assembledActive.textContent = 'Assemble la traduction';
  letterButtons.innerHTML = '';
  const uniqueLetters = shuffle(Array.from(new Set(letters)));
  uniqueLetters.forEach((letter) => {
    const btn = document.createElement('button');
    btn.className = 'letter-btn';
    btn.textContent = letter === ' ' ? '␣' : letter;
    btn.dataset.letter = letter;
    btn.dataset.remaining = counts[letter] ? counts[letter] : 1;
    btn.addEventListener('click', () => {
      if (inputLocked || btn.classList.contains('used')) return;
      const remaining = parseInt(btn.dataset.remaining, 10);
      if (remaining <= 0) return;
      userLetterInput += letter;
      letterStack.push({ letter, btn });
      assembledActive.textContent = userLetterInput;
      btn.dataset.remaining = remaining - 1;
      if (parseInt(btn.dataset.remaining, 10) <= 0) {
        btn.classList.add('used');
        btn.disabled = true;
      }
    });
    letterButtons.appendChild(btn);
  });
  updateDots(activeDots, activeWords.length, currentIndex, activeResults);
  updateProgress(activeProgress, activeStepLabel, activeCount, currentIndex, activeWords.length, 'Français → allemand');
  activeFeedback.className = 'feedback';
  activeFeedback.textContent = '';
}

function eraseLetter() {
  if (inputLocked) return;
  if (!userLetterInput.length) return;
  const last = letterStack.pop();
  userLetterInput = userLetterInput.slice(0, -1);
  if (last && last.btn) {
    let remaining = parseInt(last.btn.dataset.remaining, 10);
    remaining = remaining + 1;
    last.btn.dataset.remaining = remaining;
    last.btn.disabled = false;
    last.btn.classList.remove('used');
  }
  assembledActive.textContent = userLetterInput || 'Assemble la traduction';
}

function validateActive() {
  if (phase !== 'active' || inputLocked || !userLetterInput.trim()) return;
  const word = activeQueue[currentIndex];
  const isCorrect = normalizeAnswer(userLetterInput) === targetSanitized;
  activeResults[currentIndex] = isCorrect;
  if (isCorrect) {
    updateDots(activeDots, activeWords.length, currentIndex, activeResults);
    inputLocked = true;
    celebrate(word, word.german, () => {
      currentIndex++;
      inputLocked = false;
      renderActiveWord();
    });
    return;
  } else {
    activeFeedback.textContent = ``;
    activeFeedback.className = 'feedback';
    activeErrorThisRound = true;
    showOverlay(word.french, word.german, false, () => {
      updateDots(activeDots, activeWords.length, currentIndex, activeResults);
      currentIndex++;
      renderActiveWord();
    });
    return;
  }
}

function showGameHeading(screen) {
  screen.scrollIntoView({ block: 'start' });
  screen.querySelector('h2').focus({ preventScroll: true });
}

function finishSession() {
  phase = 'done';
  passiveScreen.style.display = 'none';
  activeScreen.style.display = 'none';
  finalScreen.style.display = 'block';
  const elapsed = Math.round((Date.now() - startTime) / 1000);
  const minutes = Math.floor(elapsed / 60);
  const seconds = elapsed % 60;
  timerResult.textContent = `Temps : ${minutes} min ${seconds < 10 ? '0' : ''}${seconds} sec`;
  const total = passiveWords.length;
  const reviewed = total === 1 ? '1 mot révisé' : `${total} mots révisés`;
  finalMessage.textContent = activeWords.length
    ? `${reviewed}, dont ${activeWords.length} dans les deux sens.`
    : `${reviewed} en traduisant vers le français.`;
  showGameHeading(finalScreen);
}

function backToList() {
  phase = 'idle';
  resetGameViews();
  sessionStartButton?.focus();
}

function clearSelection() {
  selectionState.forEach((state, index) => {
    state.passive = false;
    state.active = false;
    selectionState.set(index, state);
  });
  wordSelection.querySelectorAll('.word-card').forEach((card) => {
    const [passiveChip, activeChip] = card.querySelectorAll('.chip');
    syncSelectionState(Number(card.dataset.index), passiveChip, activeChip);
  });
  updateStartButtonState();
  setColorMode(null);
}

// Événements
function initEvents() {
  folderFilter.addEventListener('change', () => {
    currentFolderFilter = folderFilter.value;
    renderListSelector();
    renderWordSelection();
  });

  listSelector.addEventListener('change', () => {
    currentListId = listSelector.value;
    updateListMeta();
    renderWordSelection();
  });

  startButton.addEventListener('click', () => {
    const selection = getSelectedWords();
    if (selection.passiveCount >= 4) startReview(selection, startButton);
  });

  addWordsButton.addEventListener('click', addVisibleWords);
  clearSelectionButton.addEventListener('click', clearSelection);
  if (globalTags) {
    globalTags.querySelectorAll('.tag-dot').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tag = btn.dataset.tag;
        const nextTag = currentColorMode === tag ? null : tag;
        setColorMode(nextTag);
      });
    });
  }

  if (toggleColorsButton) {
    toggleColorsButton.addEventListener('click', () => {
      colorPaletteEnabled = !colorPaletteEnabled;
      globalTags.classList.toggle('hidden', !colorPaletteEnabled);
      toggleColorsButton.setAttribute('aria-expanded', colorPaletteEnabled);
      if (!colorPaletteEnabled) {
        setColorMode(null);
      }
    });
    colorPaletteEnabled = false;
    globalTags.classList.add('hidden');
  }

  for (const row of passiveKeyboard.querySelectorAll('[data-letters]')) {
    const letterKeys = document.createDocumentFragment();
    for (const letter of row.dataset.letters) {
      const key = document.createElement('button');
      key.type = 'button';
      key.className = 'letter-btn';
      key.dataset.key = letter;
      key.textContent = letter;
      letterKeys.append(key);
    }
    row.prepend(letterKeys);
  }
  passiveKeyboard.addEventListener('click', event => {
    const key = event.target.closest('button[data-key]');
    if (key) editPassiveAnswer(key.dataset.key);
  });
  passiveScreen.addEventListener('keydown', event => {
    if (event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
    const { key } = event;
    if (key === 'Enter' && event.target === passiveAnswer) {
      event.preventDefault();
      if (!event.repeat) validatePassive();
    } else if (key === 'Backspace' || /^[\p{L}\p{N}'’ -]$/u.test(key)) {
      if (key === ' ' && event.target.closest('button')) return;
      event.preventDefault();
      editPassiveAnswer(key);
    }
  });
  passiveNext.addEventListener('click', nextPassiveWord);
  passiveSubmit.addEventListener('click', validatePassive);
  document.getElementById('back-to-list-passive').addEventListener('click', backToList);

  document.getElementById('erase-letter').addEventListener('click', eraseLetter);
  document.getElementById('validate-active').addEventListener('click', validateActive);
  document.getElementById('back-to-list-active').addEventListener('click', backToList);

  document.getElementById('replay').addEventListener('click', () => {
    startReview({ passiveWords, activeWords }, sessionStartButton);
  });
  document.getElementById('restart').addEventListener('click', backToList);
}

// Bootstrap
async function bootstrap() {
  initSchoolReview(startReview);
  loadLists();
  loadNotes();
  cleanupNotes();
  renderFolderFilter();
  renderListSelector();
  renderWordSelection();
  initEvents();

  const remoteLists = await fetchLocalListsJson();
  if (remoteLists) applyRemoteLists(remoteLists);
  if (!lists.length) {
    lists = ensureDefaultPresence([]);
    saveLists();
    renderFolderFilter();
    renderListSelector();
    renderWordSelection();
  }
}

bootstrap();
