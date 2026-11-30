import { NotFoundException } from '@nestjs/common';

const isRecordNotFound = (err: unknown): boolean =>
  typeof err === 'object' && err !== null && (err as { code?: unknown }).code === 'P2025';

export async function orNotFound<T>(operation: Promise<T>, message = 'Application not found'): Promise<T> {
  try {
    return await operation;
  } catch (err) {
    if (isRecordNotFound(err)) throw new NotFoundException(message);
    throw err;
  }
}