

const MIN_QUOTE_LENGTH = 3;
const WORD_CHAR = /[\p{L}\p{N}]/u;

function isWholeWordMatch(source: string, start: number, length: number): boolean {
  const before = start === 0 ? '' : source[start - 1];
  const after = source[start + length] ?? '';
  return !WORD_CHAR.test(before) && !WORD_CHAR.test(after);
}

export function normalizeForQuoteCheck(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function quoteAppearsIn(quote: string, source: string): boolean {
  const cleanQuote = normalizeForQuoteCheck(quote);
  if (cleanQuote.length < MIN_QUOTE_LENGTH) return false;
  const cleanSource = normalizeForQuoteCheck(source);

  let from = 0;
  while (true) {
    const i = cleanSource.indexOf(cleanQuote, from);
    if (i === -1) return false;
    if (isWholeWordMatch(cleanSource, i, cleanQuote.length)) return true;
    from = i + 1; 
  }
}