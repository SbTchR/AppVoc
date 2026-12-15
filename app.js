import { matchesFrenchAnswer, normalizeAnswer, frenchDeterminer, frenchPuzzle, frenchStartLength } from './answers.js?v=effacer';
import { bindReviewMark } from './known-words.js';
import { celebrate, signalSuccess } from './success.js';
import { initSchoolReview } from './school-review.js?v=par-chapitre';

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
const activeLetterKeys = new Map();
let startTime = 0;
let sessionStartButton;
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
const activeDeterminers = document.getElementById('active-determiners');
const activeSpace = document.getElementById('active-space');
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

function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

function shuffleQuestions(words, previous) {
  const queue = shuffle([...words]);
  if (queue.length > 1 && queue.length === previous.length &&
      queue.every((word, index) => word === previous[index])) {
    [queue[0], queue[1]] = [queue[1], queue[0]];
  }
  return queue;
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

// Jeu
const alphabetExtended = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzäöüß';

function buildLetters(word) {
  const raw = word.trim();
  const chars = Array.from(raw);
  const counts = {};
  chars.forEach((c) => { counts[c] = (counts[c] || 0) + 1; });
  const letters = chars.filter(letter => letter !== ' ');
  const total = letters.length + 3;
  while (letters.length < total) {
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
  passiveQueue = shuffleQuestions(passiveWords, passiveQueue);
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
      passiveQueue = shuffleQuestions(passiveWords, passiveQueue);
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
  passivePrompt.textContent = initialPassivePrompt(word.french);
  passiveKeyboard.hidden = false;
  passiveSubmit.disabled = true;
  updateDots(passiveDots, passiveWords.length, currentIndex, passiveResults);
  updateProgress(passiveProgress, passiveStepLabel, passiveCount, currentIndex, passiveWords.length, 'Allemand → français');
  passiveSuccess.hidden = true;
  passiveFeedback.textContent = '';
}

const groupPanel = document.getElementById('group-panel');
const groupHint = document.getElementById('group-hint');
const groupTiles = document.getElementById('group-tiles');
const wordTiles = document.getElementById('word-tiles');
const undoGroup = document.getElementById('undo-group');
let pickedGroups = [];
let puzzle = null;
let typedPrefix = '';

function clearGroups() {
  puzzle = null;
  pickedGroups = [];
  groupPanel.hidden = true;
  groupTiles.replaceChildren();
  wordTiles.replaceChildren();
}

function editPassiveAnswer(key) {
  if (inputLocked) return;
  const current = passiveAnswer.value;
  passiveAnswer.value = key === 'Backspace' ? Array.from(current).slice(0, -1).join('') : current + key;
  showGroups();
}

function initialPassivePrompt(translation, typed = '') {
  if (frenchDeterminer(typed)) return 'Deux lettres après le déterminant';
  return frenchStartLength(translation) === 3 ? 'Trois premières lettres' : 'Deux premières lettres';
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
  passivePrompt.textContent = showTiles ? 'Complète la traduction' : initialPassivePrompt(translation, typedPrefix);
  if (!showTiles) {
    if (hadGroupFocus) passiveAnswer.focus({ preventScroll: true });
    return;
  }
  renderGroupTiles(groupTiles, puzzle.groups.slice(0, puzzle.wordGroupIndex),
    ['gue', 'ire', 'ain', 'our', 'ant', 'ète', 'rès', 'ion', 'ver', 'mar', 'fil', 'son']);
  renderGroupTiles(wordTiles, puzzle.groups.slice(puzzle.wordGroupIndex),
    ['bientôt', 'demain', 'souvent', 'parfois', 'ailleurs', 'ensemble', 'encore', 'toujours',
      'cependant', 'maintenant', 'derrière', 'presque', 'surtout', 'jamais', 'ensuite', 'ici']);
  undoGroup.textContent = 'Corriger le début';
  groupPanel.hidden = false;
  updateGroupStage(hadGroupFocus || passiveKeyboard.contains(focused));
}

function renderGroupTiles(container, expected, candidates) {
  if (!expected.length) return;
  const distractors = shuffle(candidates.filter(group => !puzzle.groups.includes(group))).slice(0, 2);
  for (const group of shuffle([...expected, ...distractors])) {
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
    container.append(button);
  }
}

function updateGroupStage(restoreFocus = false) {
  const showWords = wordTiles.childElementCount > 0 && pickedGroups.length >= puzzle.wordGroupIndex;
  const stageChanged = wordTiles.hidden === showWords;
  groupTiles.hidden = showWords;
  wordTiles.hidden = !showWords;
  groupHint.textContent = showWords
    ? 'Place les mots entiers dans l’ordre. Attention aux deux intrus !'
    : 'Choisis les groupes dans l’ordre. Attention aux deux intrus !';
  if (restoreFocus || stageChanged) {
    const visibleTiles = showWords ? wordTiles : groupTiles;
    visibleTiles.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
  }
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
  const letters = pickedGroups.map(button => button.textContent).join('').match(/[\p{L}\p{N}]/gu) ?? [];
  const prefix = typedPrefix.trimEnd();
  const rest = letters.map((letter, i) => {
    const separator = puzzle.separators[i] ?? '';
    const punctuation = separator.trim();
    return (i === 0 && punctuation && prefix.endsWith(punctuation)
      ? separator.slice(separator.lastIndexOf(punctuation) + punctuation.length)
      : separator) + letter;
  }).join('');
  const assembled = pickedGroups.length ? prefix + rest : typedPrefix;
  passiveAnswer.value = assembled;
  const lastGroupIsWord = pickedGroups.length > puzzle.wordGroupIndex;
  undoGroup.textContent = !pickedGroups.length ? 'Corriger le début'
    : lastGroupIsWord ? 'Retirer le dernier mot' : 'Retirer le dernier groupe';
  updateGroupStage();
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
    ? puzzle.validPrefix && pickedGroups.every((button, i) => button.textContent === puzzle.groups[i])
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
  activeQueue = shuffleQuestions(activeWords, activeQueue);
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
      activeQueue = shuffleQuestions(activeWords, activeQueue);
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
  activeLetterKeys.clear();
  setActiveKeyCount(activeSpace, counts[' '] ?? 0);
  const uniqueLetters = shuffle(Array.from(new Set(letters)));
  for (const letter of uniqueLetters) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'letter-btn';
    btn.textContent = letter;
    setActiveKeyCount(btn, counts[letter] ?? 1);
    btn.addEventListener('click', () => addActiveLetter(btn, letter));
    letterButtons.appendChild(btn);
    activeLetterKeys.set(letter, btn);
  }
  updateDots(activeDots, activeWords.length, currentIndex, activeResults);
  updateProgress(activeProgress, activeStepLabel, activeCount, currentIndex, activeWords.length, 'Français → allemand');
  activeFeedback.className = 'feedback';
  activeFeedback.textContent = '';
}

function setActiveKeyCount(button, count) {
  button.dataset.remaining = count;
  button.disabled = count === 0;
  button.classList.toggle('used', button.disabled);
}

function addActiveLetter(button, letter) {
  if (inputLocked || button.disabled) return;
  recordActiveLetter(letter, button);
}

function recordActiveLetter(letter, button) {
  userLetterInput += letter;
  letterStack.push({ button, letter });
  assembledActive.textContent = userLetterInput;
  if (button) setActiveKeyCount(button, Number(button.dataset.remaining) - 1);
}

function addActiveDeterminer(determiner) {
  if (inputLocked) return;
  const expected = activeQueue[currentIndex].german.trim().slice(userLetterInput.length);
  for (const [index, letter] of Array.from(determiner + ' ').entries()) {
    // Un raccourci peut utiliser une lettre majuscule du mot à écrire.
    const keyLetter = expected[index]?.toLowerCase() === letter ? expected[index] : letter;
    const button = letter === ' ' ? activeSpace : activeLetterKeys.get(keyLetter);
    recordActiveLetter(letter, button?.disabled ? null : button);
  }
}

function eraseLetter() {
  if (inputLocked || !letterStack.length) return;
  const { button, letter } = letterStack.pop();
  userLetterInput = userLetterInput.slice(0, -letter.length);
  if (button) setActiveKeyCount(button, Number(button.dataset.remaining) + 1);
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

// Événements
function initEvents() {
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
  activeSpace.addEventListener('click', () => addActiveLetter(activeSpace, ' '));
  activeDeterminers.addEventListener('click', event => {
    const button = event.target.closest('button[data-determiner]');
    if (button) addActiveDeterminer(button.dataset.determiner);
  });
  document.getElementById('validate-active').addEventListener('click', validateActive);
  document.getElementById('back-to-list-active').addEventListener('click', backToList);

  document.getElementById('replay').addEventListener('click', () => {
    startReview({ passiveWords, activeWords }, sessionStartButton);
  });
  document.getElementById('restart').addEventListener('click', backToList);
}

initEvents();
initSchoolReview(startReview);
