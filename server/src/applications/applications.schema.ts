import { z } from 'zod';
import { Status } from '../../generated/prisma/client';

const statusValues = Object.values(Status) as [string, ...string[]];

const noControlChars = (v: string) => !/[\u0000-\u001F\u007F]/.test(v);

const required = (max: number) =>
  z.string().trim()
    .min(1, 'must not be empty')
    .max(max, `must have at most ${max} characters`)
    .refine(noControlChars, 'must not contain control characters');

const isHttpUrl = (value: string): boolean => {
  if (!noControlChars(value) || /\s/.test(value)) return false;
  try {
    const url = new URL(value);
    return (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      url.hostname !== '' && url.username === '' && url.password === ''
    );
  } catch {
    return false;
  }
};

const urlText = z.string().trim()
  .max(2048, 'must have at most 2048 characters')
  .refine((v) => v === '' || isHttpUrl(v), 'must be a valid http or https URL without credentials');

const notesText = z.string().trim().max(5000, 'must have at most 5000 characters');
const status = z.enum(statusValues);

export const createApplicationSchema = z.object({
  companyName: required(200),
  jobRole: required(200),
  status: status.optional(),
  companyUrl: urlText.transform((v) => v || undefined).optional(),  
  notes: notesText.transform((v) => v || undefined).optional(),
}).strict();

export const updateApplicationSchema = z.object({
  id: z.uuid(),
  companyName: required(200).optional(),
  jobRole: required(200).optional(),
  status: status.optional(),
  companyUrl: urlText.transform((v) => v || null).nullish(),        
  notes: notesText.transform((v) => v || null).nullish(),
}).strict().refine(
  (v) => Object.entries(v).some(([k, val]) => k !== 'id' && val !== undefined),
  'at least one field to change is required',
);