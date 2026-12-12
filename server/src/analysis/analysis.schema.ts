import { z } from 'zod';

export const requirementSchema = z
  .object({
    text: z.string().min(1).max(200),
    importance: z.enum(['must', 'nice']),
    jobQuote: z.string().min(1).max(500),
    status: z.enum(['present', 'missing']),
    cvQuote: z.string().min(1).max(500).nullable(),
  }).strict().refine(
  (r) => (r.status === 'present') === (r.cvQuote !== null),
  {
    message: 'present needs a cvQuote, missing must not have one',
    path: ['cvQuote'],
  },
);

export type Requirement = z.infer<typeof requirementSchema>;

export const suggestionSchema = z
  .object({
    section: z.enum(['summary', 'skills','experience','projects','education','other']),
    kind: z.enum(['rephrase', 'reorder','emphasize','add_if_true']),
    change: z.string().min(1).max(1000),
    reason: z.string().min(1).max(500),
    requirement: z.string().min(1).max(200),
    cvQuote: z.string().min(1).max(500).nullable(),
  }).strict().refine(
  (r) => (r.kind !== 'add_if_true') === (r.cvQuote !== null),
  {
    message: 'rephrase, reorder and emphasize needs a cvQuote, add_if_true must not have one',
    path: ['cvQuote'],
  },
);
  export type Suggestion = z.infer<typeof suggestionSchema>;