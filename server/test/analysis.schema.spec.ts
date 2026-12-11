import { requirementSchema } from "../src/analysis/analysis.schema";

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
      values: ['present', 'missing'],
      path: ['status'],
      message: 'Invalid option: expected one of "present"|"missing"'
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
  
});