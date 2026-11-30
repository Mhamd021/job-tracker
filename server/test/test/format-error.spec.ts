import { ConflictException, HttpException, InternalServerErrorException, Logger,
  NotFoundException, UnauthorizedException } from '@nestjs/common';
import { GraphQLError, GraphQLFormattedError } from 'graphql';
import { formatError } from '../../src/common/format-error';


const run = (thrown: Error): GraphQLFormattedError => {
  const wrapped = new GraphQLError(thrown.message, { path: ['field'], originalError: thrown });
  const own = thrown instanceof GraphQLError ? thrown.extensions : { code: 'INTERNAL_SERVER_ERROR' };
  const formatted: GraphQLFormattedError = {
    message: thrown.message,
    path: ['field'],
    extensions: { ...own, stacktrace: ['at D:\\secret\\file.ts:1:1'], originalError: { message: thrown.message } },
  };
  return formatError(formatted, wrapped);
};

describe('formatError', () => {
  let logSpy: jest.SpyInstance;
  beforeEach(() => { logSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined); });
  afterEach(() => { jest.restoreAllMocks(); });

  it.each([
    { label: '401', error: new UnauthorizedException(), code: 'UNAUTHENTICATED', message: 'Unauthorized' },
    { label: '404', error: new NotFoundException('Application not found'), code: 'NOT_FOUND', message: 'Application not found' },
    { label: '409', error: new ConflictException('Email already in use'), code: 'CONFLICT', message: 'Email already in use' },
    { label: 'another 4xx', error: new HttpException('teapot', 418), code: 'UNKNOWN_CLIENT_ERROR', message: 'teapot' },
  ])('a $label error keeps its message and gets the code $code', ({ error, code, message }) => {
    const result = run(error);
    expect(result.message).toBe(message);
    expect(result.extensions).toEqual({ code });
    expect(logSpy).not.toHaveBeenCalled();
  });

  it('keeps the code and the fields of a validation error, and nothing else', () => {
    const fields = [{ field: 'password', message: 'needs a digit' }];
    const result = run(new GraphQLError('Invalid input', { extensions: { code: 'BAD_USER_INPUT', fields } }));
    expect(result.extensions).toEqual({ code: 'BAD_USER_INPUT', fields });
  });

  it('keeps a GraphQL validation error that has no resolver behind it', () => {
    const error = new GraphQLError('Cannot query field "x"', { extensions: { code: 'GRAPHQL_VALIDATION_FAILED' } });
    const result = formatError(
      { message: error.message, extensions: { code: 'GRAPHQL_VALIDATION_FAILED', stacktrace: ['at secret'] } },
      error,
    );
    expect(result.extensions).toEqual({ code: 'GRAPHQL_VALIDATION_FAILED' });
  });

  it('hides an unexpected error completely', () => {
    const result = run(new Error('boom at D:\\secret\\file.ts'));
    expect(result.message).toBe('Internal server error');
    expect(result.extensions?.code).toBe('INTERNAL_SERVER_ERROR');
    expect(result.extensions?.requestId).toEqual(expect.any(String));
    const text = JSON.stringify(result);
    expect(text).not.toContain('boom');
    expect(text).not.toContain('secret');
    expect(text).not.toContain('D:');
    expect(text).not.toContain('stacktrace');
    expect(Object.keys(result.extensions!).sort()).toEqual(['code', 'requestId']);
  });

  it('treats a 5xx HttpException as unexpected', () => {
    const result = run(new InternalServerErrorException('db password is hunter2'));
    expect(result.message).toBe('Internal server error');
    expect(JSON.stringify(result)).not.toContain('hunter2');
  });

  it('treats a GraphQL error with an unknown code as unexpected', () => {
    const result = run(new GraphQLError('weird', { extensions: { code: 'SOMETHING_ELSE' } }));
    expect(result.message).toBe('Internal server error');
  });

  it('logs the original error with the same request id that the client receives', () => {
    const result = run(new Error('boom'));
    expect(logSpy).toHaveBeenCalledTimes(1);
    expect(String(logSpy.mock.calls[0][0])).toContain('boom');
    expect(String(logSpy.mock.calls[0][0])).toContain(String(result.extensions?.requestId));
  });

  it('gives every unexpected error its own request id', () => {
    expect(run(new Error('a')).extensions?.requestId).not.toBe(run(new Error('b')).extensions?.requestId);
  });
});