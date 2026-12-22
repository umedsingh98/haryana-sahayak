const D = '[0-9\\u0966-\\u096F]';
const M = '[6-9\\u096C-\\u096F]';
const patterns = [
  // Phone first so +919876543210 is masked as [PHONE] instead of +[AADHAAR]
  [new RegExp(`(?<!${D})(?:(?:\\+91|\\+\\u096F\\u0967|91|\\u096F\\u0967)[\\s-]?|0|\\u0966)?${M}${D}{4}[\\s-]?${D}{5}(?!${D})`, 'g'), '[PHONE]'],
  // Aadhaar (12 digits, optional spaces/hyphens, ASCII or Devanagari digits)
  [new RegExp(`(?<!${D})${D}{4}[\\s-]?${D}{4}[\\s-]?${D}{4}(?!${D})`, 'g'), '[AADHAAR]'],
  // PAN
  [/\b[A-Z]{5}\d{4}[A-Z]\b/gi, '[PAN]'],
];
export function maskPii(input) {
  return patterns.reduce((s, [re, token]) => s.replace(re, token), String(input));
}
