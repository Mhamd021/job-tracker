import { requirementSchema, suggestionSchema } from "../src/analysis/analysis.schema";

const valid =
{
  text: 'NestJS',
  importance: 'must',
  jobQuote: 'Experience with NestJS',
  status: 'present',
  cvQuote: 'Built APIs with NestJS',
};

describe('requirementSchema', () => {
  it('accepts a valid requirement', () => {
    const result = requirementSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });
  it('rejects an invalid text', () => {
    const result = requirementSchema.safeParse({ ...valid, text: '' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(['text']);
    const result2 = requirementSchema.safeParse({ ...valid, text: 'a'.repeat(201) });
    expect(result2.success).toBe(false);
    expect(result2.error?.issues[0].path).toEqual(['text']);
    const result3 = requirementSchema.safeParse({ ...valid, text: 'a'.repeat(200) });
    expect(result3.success).toBe(true);
  });
  it('rejects an invalid importance', () => {
    const result = requirementSchema.safeParse({ ...valid, importance: '' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(['importance']);
    const result2 = requirementSchema.safeParse({ ...valid, importance: 'invalid' });
    expect(result2.success).toBe(false);
    expect(result2.error?.issues[0].path).toEqual(['importance']);
  });
  it('rejects an invalid status', () => {
    const result = requirementSchema.safeParse({ ...valid, status: '' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(['status']);
    const result2 = requirementSchema.safeParse({ ...valid, status: 'invalid' });
    expect(result2.success).toBe(false);
    expect(result2.error?.issues[0].path).toEqual(['status']);
  });
  it('rejects an invalid jobQuote', () => {

    const result = requirementSchema.safeParse({ ...valid, jobQuote: '' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(['jobQuote']);
    const result2 = requirementSchema.safeParse({ ...valid, jobQuote: 'a'.repeat(501) });
    expect(result2.success).toBe(false);
    expect(result2.error?.issues[0].path).toEqual(['jobQuote']);
    const result3 = requirementSchema.safeParse({ ...valid, jobQuote: 'a'.repeat(500) });
    expect(result3.success).toBe(true);
  });
  it('rejects an invalid cvQuote and accept null ', () => {
    const result = requirementSchema.safeParse({ ...valid, cvQuote: '' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(['cvQuote']);
    const result2 = requirementSchema.safeParse({ ...valid, cvQuote: 'a'.repeat(501) });
    expect(result2.success).toBe(false);
    expect(result2.error?.issues[0].path).toEqual(['cvQuote']);
    const result3 = requirementSchema.safeParse({ ...valid, status: 'missing', cvQuote: null });
    expect(result3.success).toBe(true);
    const result4 = requirementSchema.safeParse({ ...valid, cvQuote: 'a'.repeat(500) });
    expect(result4.success).toBe(true);
  });

  it('rejects extra properties', () => {
    const result = requirementSchema.safeParse({ ...valid, extra: 'extra' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({
      code: 'unrecognized_keys',
      keys: ['extra'],
    });
  });

  it('rejects missing properties', () => {
    const result = requirementSchema.safeParse({
      text: 'NestJS',
      importance: 'must',
      jobQuote: 'Experience with NestJS',
      cvQuote: 'Built APIs with NestJS'
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({
      code: 'invalid_value',
      path: ['status'],
    });

  });
  it('rejects missing nullable cvQuote', () => {
    const result = requirementSchema.safeParse({
      text: 'NestJS',
      importance: 'must',
      jobQuote: 'Experience with NestJS',
      status: 'present'
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({
      code: 'invalid_type',
      path: ['cvQuote'],
    });

  });
  it('reject status is present and cvQuote null', () => {
    const result = requirementSchema.safeParse({
      ...valid,
      cvQuote: null
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({
      code: 'custom',
      path: ['cvQuote'],
      message: 'present needs a cvQuote, missing must not have one'
    });
  });
  it('reject status is missing and cvQuote is a real quote', () => {
    const result = requirementSchema.safeParse({
      ...valid,
      status: 'missing',
      cvQuote: 'real quote'
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({
      code: 'custom',
      path: ['cvQuote'],
      message: 'present needs a cvQuote, missing must not have one'

    });
  });

  it('accepts status is present with real quote', () => {
    const result = requirementSchema.safeParse({
      ...valid,
      cvQuote: 'real quote'
    });
    expect(result.success).toBe(true);
  });
  it('accepts status is missing with null quote', () => {
    const result = requirementSchema.safeParse({
      ...valid,
      status: 'missing',
      cvQuote: null
    });
    expect(result.success).toBe(true);
  });

  it('reports the field error and skips the cross-field rule when the shape is wrong', () => {
    const result = requirementSchema.safeParse({ ...valid, importance: 'invalid', cvQuote: null });
    expect(result.success).toBe(false);
    expect(result.error?.issues).toHaveLength(1);
    expect(result.error?.issues[0].path).toEqual(['importance']);
  });



  /*
  Write the schema and tests: a valid one for each kind,
   wrong-pairing cases for the refinement (a rephrase with no quote, an add_if_true with a quote), an unknown kind, an extra field, and the length limits.
  */

});

const validSuggestion =
{
  section: 'skills',
  kind: 'rephrase',
  change: 'change in skills',
  reason: 'does not show your exp in x',
  requirement: 'text',
  cvQuote: 'cvQuote',
};
describe('suggestionSchema', () => {

  it('accepts a valid suggestion', () => {
    const result = suggestionSchema.safeParse(validSuggestion);
    expect(result.success).toBe(true);
  });

  it('rejects invalid section', () => {
    const result = suggestionSchema.safeParse({ ...validSuggestion, section: 'invalid' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(['section']);
  });
  it('rejects invalid kind', () => {
    const result = suggestionSchema.safeParse({ ...validSuggestion, kind: 'invalid' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(['kind']);
  });
  it('rejects invalid change', () => {
    const result = suggestionSchema.safeParse({ ...validSuggestion, change: '' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(['change']);
    const result2 = suggestionSchema.safeParse({ ...validSuggestion, change: 'a'.repeat(1001) });
    expect(result2.success).toBe(false);
    expect(result2.error?.issues[0].path).toEqual(['change']);
    const result3 = suggestionSchema.safeParse({ ...validSuggestion, change: 'a'.repeat(1000) });
    expect(result3.success).toBe(true);
  });
  it('rejects invalid reason', () => {
    const result = suggestionSchema.safeParse({ ...validSuggestion, reason: '' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(['reason']);
    const result2 = suggestionSchema.safeParse({ ...validSuggestion, reason: 'a'.repeat(501) });
    expect(result2.success).toBe(false);
    expect(result2.error?.issues[0].path).toEqual(['reason']);
    const result3 = suggestionSchema.safeParse({ ...validSuggestion, reason: 'a'.repeat(500) });
    expect(result3.success).toBe(true);
  });
  it('rejects invalid requirement', () => {
    const result = suggestionSchema.safeParse({ ...validSuggestion, requirement: '' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(['requirement']);
    const result2 = suggestionSchema.safeParse({ ...validSuggestion, requirement: 'a'.repeat(201) });
    expect(result2.success).toBe(false);
    expect(result2.error?.issues[0].path).toEqual(['requirement']);
    const result3 = suggestionSchema.safeParse({ ...validSuggestion, requirement: 'a'.repeat(200) });
    expect(result3.success).toBe(true);
  });
  it('rejects an invalid cvQuote and accept null ', () => {
    const result = suggestionSchema.safeParse({ ...validSuggestion, cvQuote: '' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(['cvQuote']);
    const result2 = suggestionSchema.safeParse({ ...validSuggestion, cvQuote: 'a'.repeat(501) });
    expect(result2.success).toBe(false);
    expect(result2.error?.issues[0].path).toEqual(['cvQuote']);
    const result3 = suggestionSchema.safeParse({ ...validSuggestion, kind: 'add_if_true', cvQuote: null });
    expect(result3.success).toBe(true);
    const result4 = suggestionSchema.safeParse({ ...validSuggestion, cvQuote: 'a'.repeat(500) });
    expect(result4.success).toBe(true);
  });

  it(' reject rephrase without cvQuote', () => {
    const result = suggestionSchema.safeParse({ ...validSuggestion, cvQuote: null });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({
      code: 'custom',
      path: ['cvQuote'],
      message: 'rephrase, reorder and emphasize needs a cvQuote, add_if_true must not have one'
    });
  });

  it(' reject reorder without cvQuote', () => {
    const result = suggestionSchema.safeParse({ ...validSuggestion, kind: 'reorder', cvQuote: null });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({
      code: 'custom',
      path: ['cvQuote'],
      message: 'rephrase, reorder and emphasize needs a cvQuote, add_if_true must not have one'
    });
  });
  it(' accepts reorder with a cvQuote', () => {
    const result = suggestionSchema.safeParse({ ...validSuggestion, kind: 'reorder', cvQuote: 'valid cvquote' });
    expect(result.success).toBe(true);

  });
  it(' reject emphasize without cvQuote', () => {
    const result = suggestionSchema.safeParse({ ...validSuggestion, kind: 'emphasize', cvQuote: null });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({
      code: 'custom',
      path: ['cvQuote'],
      message: 'rephrase, reorder and emphasize needs a cvQuote, add_if_true must not have one'
    });
  });
  it(' accepts emphasize with a cvQuote', () => {
    const result = suggestionSchema.safeParse({ ...validSuggestion, kind: 'emphasize', cvQuote: 'valid cvquote' });
    expect(result.success).toBe(true);

  });
  it(' reject add_if_true with a cvQuote', () => {
    const result = suggestionSchema.safeParse({ ...validSuggestion, kind: 'add_if_true', cvQuote: 'valid quote' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({
      code: 'custom',
      path: ['cvQuote'],
      message: 'rephrase, reorder and emphasize needs a cvQuote, add_if_true must not have one'
    });
  });
  it('rejects extra properties', () => {
    const result = suggestionSchema.safeParse({ ...validSuggestion, extra: 'extra' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({
      code: 'unrecognized_keys',
      keys: ['extra'],
    });
  });

  it('reject missing properties', () => {
    const result = suggestionSchema.safeParse({
      section: 'skills',
      kind: 'rephrase',
      reason: 'does not show your exp in x',
      requirement: 'text',
      cvQuote: 'cvQuote',
    });
    expect(result.success).toBe(false);
  });
});