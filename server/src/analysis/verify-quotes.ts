import { AnalysisOutput } from './analysis.schema';
import { quoteAppearsIn } from './quote-check';

export type QuoteProblem = { path: (string | number)[]; message: string };

export function findUnverifiedQuotes(
  output: AnalysisOutput,
  sources: { cvText: string; jobText: string },
): QuoteProblem[] {
  const problems: QuoteProblem[] = [];

  output.requirements.forEach((r, i) => {
    if (!quoteAppearsIn(r.jobQuote, sources.jobText)) {
      problems.push({
        path: ['requirements', i, 'jobQuote'],
        message: 'Quote not found in job description',
      });
    }
    if (r.cvQuote !== null && !quoteAppearsIn(r.cvQuote, sources.cvText)) {
      problems.push({
        path: ['requirements', i, 'cvQuote'],
        message: 'cvQuote must appear in the cv'
      });

    }
  });

  output.suggestions.forEach((s, i) => {
    if (s.cvQuote !== null && !quoteAppearsIn(s.cvQuote, sources.cvText)) {
      problems.push({
        path: ['suggestions', i, 'cvQuote'],
        message: 'cvQuote must appear in the cv'
      });

    }
  });

  return problems;
}