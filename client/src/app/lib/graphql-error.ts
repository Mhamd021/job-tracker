import { ClientError } from 'graphql-request';
import type { GraphQLError } from 'graphql';

function isFieldError(value: unknown): value is { field: string; message: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'field' in value &&
    typeof value.field === 'string' &&
    'message' in value &&
    typeof value.message === 'string'
  );
}

function formatValidationFields(fields: unknown): string | undefined {
  if (!Array.isArray(fields)) return undefined;

  const messages = fields
    .filter(isFieldError)
    .map(({ field, message }) => (field ? `${field}: ${message}` : message));

  return messages.length ? `Please check: ${messages.join('; ')}` : undefined;
}

function formatGraphQLError(error: GraphQLError): string {
  const code = error.extensions.code;

  switch (code) {
    case 'CONFLICT':
      return error.message || 'This action conflicts with existing data.';
    case 'BAD_USER_INPUT':
      return (
        formatValidationFields(error.extensions.fields) ??
        error.message ??
        'Please check the information you entered.'
      );
    case 'UNAUTHENTICATED':
      return 'Authentication failed. Check your email and password, or sign in again.';
    case 'FORBIDDEN':
      return "You don't have permission to do that.";
    case 'NOT_FOUND':
      return 'The requested item could not be found.';
    case 'INTERNAL_SERVER_ERROR': {
      const requestId = error.extensions.requestId;
      return typeof requestId === 'string'
        ? `Something went wrong on the server. Please try again. Reference: ${requestId}`
        : 'Something went wrong on the server. Please try again.';
    }
    case 'GRAPHQL_VALIDATION_FAILED':
      return 'The request was invalid. Please refresh and try again.';
    default:
      return 'The request could not be completed. Please try again.';
  }
}

export function getUserFacingGraphQLError(error: unknown): string {
  if (!(error instanceof ClientError)) {
    return 'Unable to reach the server. Check your connection and try again.';
  }

  const errors = error.response.errors;
  if (!errors?.length) {
    return 'Unable to reach the server. Check your connection and try again.';
  }

  return [...new Set(errors.map(formatGraphQLError))].join(' ');
}
