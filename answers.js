export function normalizeAnswer(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[\s'’\-.,;:!?]/g, '');
}

function normalizeFrenchAnswer(value) {
  return normalizeAnswer(value)
    .replace(/[()…«»“”"]/g, '')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae');
}

const genderEndings = {
  'eau-elle': { masculine: 'eau', feminine: 'elle' },
  'eux-euse': { masculine: 'eux', feminine: 'euse' },
  '-e': { masculine: '', feminine: 'e' },
};
const genderNotation = /(\p{L}+?)(eau-elle|eux-euse|-e)(?!\p{L})/gu;

function frenchForms(translation) {
  const withNotes = translation.trim();
  const withoutNotes = withNotes.replace(/\s*\([^()]*\)/g, '').trim();
  const candidates = [];
  const isPhrase = /[.!?…]/.test(withoutNotes) || /^(?:oui|non|si)\s*,/i.test(withoutNotes);
  if (!isPhrase) {
    const alternatives = withoutNotes.split(/,\s+|;\s*/);
    for (const alternative of alternatives) {
      const words = alternative.trim();
      const forms = /^[\p{L}'’-]+(?:\s*\/\s*[\p{L}'’-]+)+$/u.test(words) ? words.split('/') : [words];
      for (const form of forms) {
        candidates.push(form.trim(), form.trim().replace(articlePattern, ''));
      }
    }
  }
  candidates.push(withoutNotes, withNotes);
  const forms = new Set();
  for (const candidate of candidates) {
    for (const gender of ['masculine', 'feminine']) {
      forms.add(candidate.replace(genderNotation, (_, stem, suffix) => stem + genderEndings[suffix][gender]));
    }
    forms.add(candidate);
  }
  return [...forms].filter(Boolean);
}

export function matchesFrenchAnswer(value, translation) {
  const answer = normalizeFrenchAnswer(value);
  return Boolean(answer) && frenchForms(translation).some(form => normalizeFrenchAnswer(form) === answer);
}

const articlePattern = /^(?:(?:le|la|les|un|une|des)\s+|l['’]\s*)/i;
const phrasePrefixLength = 3;
const groupSize = 3;
const phraseLetterCutoff = 12;

export function frenchDeterminer(value) {
  return value.trimStart().match(articlePattern)?.[0] ?? '';
}

function letterCount(value) {
  return value.match(/\p{L}/gu)?.length ?? 0;
}

function wordTokens(value) {
  return [...value.matchAll(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)];
}

function startsWithThree(form) {
  return letterCount(form) > phraseLetterCutoff &&
    form.replace(articlePattern, '').split(/\s+/).filter(part => /\p{L}/u.test(part)).length > 1;
}

export function frenchStartLength(translation) {
  return startsWithThree(frenchForms(translation)[0] ?? '') ? phrasePrefixLength : 2;
}

function remainingGroups(letters, count, word, hasWordStage) {
  const tokens = wordTokens(word);
  const tokenStarts = new Set(tokens.map(token => token.index));
  const firstUntyped = letters[count]?.index ?? word.length;
  const thirteenthLetter = letters.filter(letter => /\p{L}/u.test(letter[0]))[phraseLetterCutoff]?.index ?? word.length;
  const cutoffIndex = Math.max(firstUntyped, thirteenthLetter);
  // Déplacer la coupure au prochain début de mot si elle tombe au milieu.
  const wholeWords = hasWordStage
    ? tokens.filter(token => token.index >= cutoffIndex)
    : [];
  const wordStageBoundary = wholeWords[0]?.index ?? word.length;
  const groups = [];
  const separators = [];
  let group = '';
  let size = 0;
  for (let i = count; i < letters.length; i++) {
    const previous = letters[i - 1];
    const letter = letters[i];
    const separator = word.slice(previous.index + previous[0].length, letter.index);
    separators.push(separator);
    if (letter.index >= wordStageBoundary) continue;
    if (size === groupSize || (size > 0 && tokenStarts.has(letter.index))) {
      groups.push(group);
      group = '';
      size = 0;
    }
    group += letter[0];
    size++;
  }
  if (group) groups.push(group);
  return {
    groups: [...groups, ...wholeWords.map(token => token[0])],
    separators,
    wordGroupIndex: groups.length,
  };
}

export function frenchPuzzle(value, translation) {
  const typed = normalizeFrenchAnswer(value);
  if (!typed) return null;
  const determiner = frenchDeterminer(value);
  const typedCount = letterCount(value);
  if (determiner && typedCount < letterCount(determiner) + 2) return null;
  let fallback = null;
  const forms = frenchForms(translation);
  const minimum = startsWithThree(forms[0] ?? '') ? phrasePrefixLength : 2;
  const enteredArticle = minimum === 2 ? normalizeFrenchAnswer(determiner) : '';
  for (const form of forms) {
    const hasWordStage = minimum === phrasePrefixLength && startsWithThree(form);
    const formArticle = frenchDeterminer(form);
    // Les phrases commençant par « les » attendent aussi deux lettres
    // après l’article si l’élève tape au clavier avant d’ajouter l’espace.
    if (minimum === phrasePrefixLength && formArticle &&
        typed.startsWith(normalizeFrenchAnswer(formArticle)) &&
        typedCount < letterCount(formArticle) + 2) continue;
    const article = minimum === 2 ? formArticle : '';
    const word = form.slice(article.length).toLowerCase().normalize('NFC');
    const letters = [...word.matchAll(/[\p{L}\p{N}]/gu)];
    const start = normalizeFrenchAnswer(letters.slice(0, minimum).map(match => match[0]).join(''));
    if (!start) continue;
    const withArticle = normalizeFrenchAnswer(article);
    if (enteredArticle && enteredArticle !== withArticle) continue;
    const prefix = enteredArticle || typed.startsWith(withArticle + start) ? typed.slice(withArticle.length) : typed;
    if (!prefix.startsWith(start)) continue;

    // Une ligature telle que « œ » peut occuper deux caractères au clavier.
    let consumed = 0;
    let expected = '';
    while (consumed < letters.length && expected.length < prefix.length) {
      expected += normalizeFrenchAnswer(letters[consumed][0]);
      consumed++;
    }
    if (expected === prefix) {
      return { ...remainingGroups(letters, consumed, word, hasWordStage), validPrefix: true };
    }
    // Une faute après les premières lettres ne doit ni masquer les
    // propositions ni permettre de valider une traduction incorrecte.
    if (!fallback && consumed < letters.length) {
      fallback = { ...remainingGroups(letters, consumed, word, hasWordStage), validPrefix: false };
    }
  }
  return fallback;
}
