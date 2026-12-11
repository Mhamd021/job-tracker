import { z } from 'zod';

export const requirementSchema = z
  .object({
    text: z.string().min(1).max(200),
    importance: z.enum(['must', 'nice']),
    jobQuote: z.string().min(1).max(500),
    status: z.enum(['present', 'missing']),
    cvQuote: z.string().min(1).max(500).nullable(),
  })
  .strict();

export type Requirement = z.infer<typeof requirementSchema>;