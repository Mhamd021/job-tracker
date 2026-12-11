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