import { runAnalysis } from "../src/analysis/pipeline";
import { FakeAnalyzer } from "./helpers/fake-analyzer";
import {validOutput } from "./helpers/analysis-fixtures";


describe('analyzer', () => {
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

});

