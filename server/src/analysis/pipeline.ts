import { analysisOutputSchema } from './analysis.schema';
import { JobAnalyzer, AnalysisResult } from './analyzer';
import { computeScore } from './score';
import { findUnverifiedQuotes } from './verify-quotes';


export async function runAnalysis(
  analyzer: JobAnalyzer,
  input: { cvText: string; jobText: string },
): Promise<AnalysisResult> {
  let answer: string;
  try {
    answer = await analyzer.analyze(input);
  } catch {
    return { ok: false, reason: 'provider_failed' };
  }

  let json: unknown;
  try {
    json = JSON.parse(answer);
  } catch {
    return { ok: false, reason: 'invalid_json' };
  }
  const parsed = analysisOutputSchema.safeParse(json);
  if (!parsed.success) return { ok: false, reason: 'invalid_shape' };

  const problems = findUnverifiedQuotes(parsed.data, input);
  if (problems.length > 0) return { ok: false, reason: 'unverified_quotes' };

  return {
    ok: true,
    value: {
      output: parsed.data,
      score: computeScore(parsed.data.requirements),
    },
  };

}

/*
The pipeline is the manager's checklist: four gates in order. If the answer fails a gate, it stops there with a named reason.

Asking the AI. If the provider crashes or is unreachable: provider_failed.
Is it a readable form at all? If the AI answered with a chatty sentence like "Sure! Here is your analysis...", it isn't a form: invalid_json.
Is the form filled in correctly? Right fields, allowed values, sensible lengths, and the rules between fields. This check is your schema from 7b. If it fails: invalid_shape.
Are the quotes real? Every quote must actually appear in your CV or in the job text. This is your quote check from 7c. If it fails: unverified_quotes.
*/