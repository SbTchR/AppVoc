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

export function frenchPuzzle(value, translation) {
  const typed = normalizeFrenchAnswer(value);
  if (!typed) return null;
  for (const form of frenchForms(translation)) {
    const article = form.match(articlePattern)?.[0] || '';
    const word = form.slice(article.length).toLowerCase().normalize('NFC');
    const letters = [...word.matchAll(/[\p{L}\p{N}]/gu)];
    const prefix = letters.slice(0, 2).map(match => match[0]).join('');
    if (typed === normalizeFrenchAnswer(prefix) || typed === normalizeFrenchAnswer(article + prefix)) {
      const rest = letters.slice(2);
      const pairs = rest.map(match => match[0]).join('').match(/.{1,2}/gu) || [];
      const separators = rest.map((match, i) => {
        const previous = letters[i + 1];
        return word.slice(previous.index + previous[0].length, match.index);
      });
      return { pairs, separators };
    }
  }
  return null;
}
