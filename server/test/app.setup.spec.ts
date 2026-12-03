import { configureApp, parseOrigins } from "../src/app.setup";
describe('parseOrigins', () => {
  it('parses comma separated origins', () => {
    expect(
      parseOrigins(' http://a.com , http://b.com ,,'),
    ).toEqual([
      'http://a.com',
      'http://b.com',
    ]);
  });

  it('returns empty array for undefined', () => {
    expect(parseOrigins(undefined)).toEqual([]);
  });

  it('returns empty array for empty string', () => {
    expect(parseOrigins('')).toEqual([]);
  });
});

describe('configureApp', () => {
  it('configures cors and shutdown hooks', () => {
    const enableCors = jest.fn();
    const enableShutdownHooks = jest.fn();

    const app = {
      enableCors,
      enableShutdownHooks,
    } as any;

    configureApp(app, [
      'http://a.com',
      'http://b.com',
    ]);

    expect(enableCors).toHaveBeenCalledWith({
      origin: ['http://a.com', 'http://b.com'],
      credentials: true,
    });

    expect(enableShutdownHooks).toHaveBeenCalled();
  });
});