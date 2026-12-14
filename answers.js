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
const phraseGroupCount = 3;
const groupSize = 3;
const phraseLetterCutoff = phrasePrefixLength + phraseGroupCount * groupSize;

function wordTokens(value) {
  return [...value.matchAll(/[\p{L}\p{N}](?:\S*[\p{L}\p{N}])?/gu)];
}

function startsWithThree(form) {
  return form.match(/\p{L}/gu)?.length > phraseLetterCutoff &&
    wordTokens(form.replace(articlePattern, '')).length > 1;
}

export function frenchStartLength(translation) {
  return startsWithThree(frenchForms(translation)[0] ?? '') ? phrasePrefixLength : 2;
}

function remainingGroups(letters, count, word, hasWordStage) {
  const wordStageStart = hasWordStage ? Math.max(phraseLetterCutoff, count) : letters.length;
  const boundary = letters[wordStageStart]?.index ?? word.length;
  const wholeWords = hasWordStage
    ? wordTokens(word).filter(token => token.index + token[0].length > boundary)
    : [];
  const firstWord = wholeWords[0];
  // La douzième lettre peut couper un mot. Afficher le mot entier et
  // ajouter seulement ses lettres manquantes quand il est sélectionné.
  const wordOverlap = firstWord
    ? letters.slice(0, wordStageStart).filter(letter => letter.index >= firstWord.index).length
    : 0;
  const groups = [];
  const separators = [];
  let group = '';
  let size = 0;
  for (let i = count; i < letters.length; i++) {
    const previous = letters[i - 1];
    const letter = letters[i];
    const separator = word.slice(previous.index + previous[0].length, letter.index);
    separators.push(separator);
    if (i >= wordStageStart) continue;
    if (size === groupSize || (!hasWordStage && size > 0 && /\s/.test(separator))) {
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
    wordOverlap,
  };
}

export function frenchPuzzle(value, translation) {
  const typed = normalizeFrenchAnswer(value);
  if (!typed) return null;
  let fallback = null;
  const forms = frenchForms(translation);
  const minimum = startsWithThree(forms[0] ?? '') ? phrasePrefixLength : 2;
  for (const form of forms) {
    const hasWordStage = minimum === phrasePrefixLength && startsWithThree(form);
    const article = minimum === 2 ? form.match(articlePattern)?.[0] || '' : '';
    const word = form.slice(article.length).toLowerCase().normalize('NFC');
    const letters = [...word.matchAll(/[\p{L}\p{N}]/gu)];
    const start = normalizeFrenchAnswer(letters.slice(0, minimum).map(match => match[0]).join(''));
    if (!start) continue;
    const withArticle = normalizeFrenchAnswer(article);
    const prefix = typed.startsWith(withArticle + start) ? typed.slice(withArticle.length) : typed;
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
