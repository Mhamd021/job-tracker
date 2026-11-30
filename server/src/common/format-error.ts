import { randomUUID } from 'node:crypto';
import { HttpException, Logger } from '@nestjs/common';
import { unwrapResolverError } from '@apollo/server/errors';
import type { GraphQLFormattedError } from 'graphql';

const logger = new Logger('GraphQLErrorFormatter');

const CODE_BY_STATUS: Record<number, string> = {
  400: 'BAD_USER_INPUT',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
};

const INTENTIONAL_CODES = new Set(['BAD_USER_INPUT', 'GRAPHQL_VALIDATION_FAILED']);

export function formatError(
  formatted: GraphQLFormattedError,
  error: unknown,
): GraphQLFormattedError {
  const original = unwrapResolverError(error);
  const where = { locations: formatted.locations, path: formatted.path };

  if (original instanceof HttpException && original.getStatus() < 500) {
    return {
      ...where,
      message: original.message,
      extensions: { code: CODE_BY_STATUS[original.getStatus()] ?? 'UNKNOWN_CLIENT_ERROR' },
    };
  }


  const code = formatted.extensions?.code;
  if (typeof code === 'string' && INTENTIONAL_CODES.has(code)) {
    return {
      ...where,
      message: formatted.message,
      extensions: {
        code,
        ...(formatted.extensions?.fields ? { fields: formatted.extensions.fields } : {}),
      },
    };
  }

  const requestId = randomUUID();
  logger.error(
    `Unexpected error [requestId=${requestId}]: ${original instanceof Error ? original.message : String(original)}`,
    original instanceof Error ? original.stack : undefined,
  );
  return {
    ...where,
    message: 'Internal server error',
    extensions: { code: 'INTERNAL_SERVER_ERROR', requestId },
  };
}