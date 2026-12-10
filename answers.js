export function searchKey(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/’/g, "'");
}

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

export function matchesFrenchAnswer(value, translation) {
  const answer = normalizeFrenchAnswer(value);
  if (!answer) return false;

  const withNotes = translation.trim();
  const withoutNotes = withNotes.replace(/\s*\([^()]*\)/g, '').trim();
  const candidates = [withNotes, withoutNotes];
  const isPhrase = /[.!?…]/.test(withoutNotes) || /^(?:oui|non|si)\s*,/i.test(withoutNotes);
  if (!isPhrase) {
    const alternatives = withoutNotes.split(/,\s+|;\s*/);
    for (const alternative of alternatives) {
      const words = alternative.trim();
      const forms = /^[\p{L}'’-]+(?:\s*\/\s*[\p{L}'’-]+)+$/u.test(words) ? words.split('/') : [words];
      for (const form of forms) {
        candidates.push(form, form.trim().replace(/^(?:(?:le|la|les|un|une|des)\s+|l['’]\s*)/i, ''));
      }
    }
  }
  return candidates.some((candidate) => {
    if (normalizeFrenchAnswer(candidate) === answer) return true;
    return ['masculine', 'feminine'].some((gender) => {
      const expanded = candidate.replace(genderNotation, (_, stem, suffix) => stem + genderEndings[suffix][gender]);
      return normalizeFrenchAnswer(expanded) === answer;
    });
  });
}
