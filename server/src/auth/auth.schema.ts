import { z } from 'zod';

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));

export const newPasswordSchema = z
  .string()
  .min(8, 'must have at least 8 characters')
  .refine((v) => Buffer.byteLength(v, 'utf8') <= 72, 'must have at most 72 bytes')
  .refine((v) => /\p{Ll}/u.test(v), 'needs a lowercase letter')
  .refine((v) => /\p{Lu}/u.test(v), 'needs an uppercase letter')
  .refine((v) => /\p{N}/u.test(v), 'needs a digit')
  .refine((v) => /[^\p{L}\p{N}]/u.test(v), 'needs a special character');

export const registerSchema = z.object({ email: emailSchema, password: newPasswordSchema }).strict();
export const loginSchema = z
  .object({
    email: emailSchema,
    password: z
      .string()
      .min(1, 'must not be empty')
      .refine((v) => Buffer.byteLength(v, 'utf8') <= 128, 'must have at most 128 bytes'),
  })
  .strict();