import { runAnalysis } from "../src/analysis/pipeline";
import { FakeAnalyzer } from "./helpers/fake-analyzer";
import { sources, validOutput } from "./helpers/analysis-fixtures";


describe('analyzer', () => {

   it('returns provider_failed when the provider throws', async () => {
      const analyzer = new FakeAnalyzer([new Error('network down')]);
      const result = await runAnalysis(analyzer, { cvText: 'x', jobText: 'y' });
      expect(result).toEqual({ ok: false, reason: 'provider_failed' });
   });

   it('returns invalid json when the json is invalid', async () => {
      const analyzer = new FakeAnalyzer(['Sure! Here is your analysis...']);
      const result = await runAnalysis(analyzer, { cvText: 'x', jobText: 'y' });
      expect(result).toEqual({ ok: false, reason: 'invalid_json' });

   });
   it('returns invalid_shape when the answer is the number 42', async () => {
      const analyzer = new FakeAnalyzer(['42']);
      const result = await runAnalysis(analyzer, { cvText: 'x', jobText: 'y' });
      expect(result).toEqual({ ok: false, reason: 'invalid_shape' });
   });
   it('returns invalid_shape when the answer is null', async () => {
      const analyzer = new FakeAnalyzer(['null']);
      const result = await runAnalysis(analyzer, { cvText: 'x', jobText: 'y' });
      expect(result).toEqual({ ok: false, reason: 'invalid_shape' });
   });
   it('returns invalid_shape when the answer is {}', async () => {
      const analyzer = new FakeAnalyzer(['{}']);
      const result = await runAnalysis(analyzer, { cvText: 'x', jobText: 'y' });
      expect(result).toEqual({ ok: false, reason: 'invalid_shape' });
   });

   it('returns ok when the answer is a valid shape', async () => {
      const answer = JSON.stringify(validOutput);
      const analyzer = new FakeAnalyzer([answer]);
      const result = await runAnalysis(analyzer, {
         cvText: 'Built APIs with NestJS',
         jobText: 'We need NestJS and Redis experience',
      });
      expect(result).toMatchObject({ ok: true, value: { score: 100 } });
   });

   it('returns unverified_quotes when a cvQuote is invented', async () => {
      const output =
      {
         ...validOutput,
         requirements: [{ ...validOutput.requirements[0], cvQuote: 'invented quote' }],
      }
      const answer = JSON.stringify(output);
      const analyzer = new FakeAnalyzer([answer]);
      const result = await runAnalysis(analyzer, { ...sources });
      expect(result).toMatchObject({ ok: false, reason: 'unverified_quotes' });
   });

   it('passes the CV and job text to the provider unchanged', async () => {
  const analyzer = new FakeAnalyzer([JSON.stringify(validOutput)]);
  const result = await runAnalysis(analyzer, { ...sources });
  expect(result.ok).toBe(true);
  expect(analyzer.calls).toHaveLength(1);
  expect(analyzer.calls[0]).toEqual(sources);
});
   it(' no second try after a failure', async () => {
      const analyzer = new FakeAnalyzer(['Sure! Here is your analysis...']);
      const result = await runAnalysis(analyzer, { cvText: 'x', jobText: 'y' });
      expect(result).toEqual({ ok: false, reason: 'invalid_json' });
      expect(analyzer.calls).toHaveLength(1);

   });
   it('rejects an answer with an extra field a hidden instruction could add', async () => {
  const hijacked = { ...validOutput, score: 100 };
  const analyzer = new FakeAnalyzer([JSON.stringify(hijacked)]);
  const result = await runAnalysis(analyzer, { ...sources });
  expect(result).toEqual({ ok: false, reason: 'invalid_shape' });
});

});

