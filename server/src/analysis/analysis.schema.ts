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

  export const analysisOutputSchema = z
  .strictObject({
    requirements: z.array(requirementSchema).min(1).max(30),
    suggestions: z.array(suggestionSchema).max(30),
  })
  .superRefine((out, ctx) => {
    const byText = new Map<string, Requirement>();

    out.requirements.forEach((r, i) => {
      const key = r.text.trim().toLowerCase();
      if (byText.has(key)) {
        ctx.addIssue({
          code: 'custom',
          message: 'duplicate requirement text',
          path: ['requirements', i, 'text'],
        });
      }
      byText.set(key, r);
    });

    out.suggestions.forEach((s, i) => {
      const req = byText.get(s.requirement.trim().toLowerCase());

      if (!req) {
        ctx.addIssue({
          code: 'custom',
          message: 'no matching requirement',
          path: ['suggestions', i, 'requirement'],
        });
      }
      
      if (req && (s.kind === 'add_if_true') !== (req.status === 'missing')) {
        ctx.addIssue({
          code: 'custom',
          message: 'suggestion kind does not match requirement status',
          path: ['suggestions', i, 'kind'],
        });
      }
    });
  });
  export type AnalysisOutput = z.infer<typeof analysisOutputSchema>;