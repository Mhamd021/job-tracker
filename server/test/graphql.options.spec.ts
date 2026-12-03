import { GraphQLModule, GRAPHQL_MODULE_OPTIONS } from '@nestjs/graphql';
import { graphqlSecurityOptions } from '../src/graphql.options';
import { AppModule } from '../src/app.module';

describe('graphqlSecurityOptions', () => {
  it.each([
    ['production', { introspection: false, playground: false }],
    ['prod', { introspection: false, playground: false }],
    ['Production', { introspection: false, playground: false }],
    [undefined, { introspection: false, playground: false }],
    ['development', { introspection: true, playground: true }],
    ['test', { introspection: true, playground: true }],
  ])('returns the expected options for NODE_ENV=%s', (nodeEnv, expected) => {
    expect(graphqlSecurityOptions(nodeEnv)).toEqual(expected);
  });
});

describe('AppModule GraphQL security configuration', () => {
  it('passes the security options to the registered GraphQL module', () => {
    const graphQLImport = Reflect.getMetadata('imports', AppModule).find(
      (module: { module?: unknown }) => module.module === GraphQLModule,
    );
    const optionsProvider = graphQLImport.providers.find(
      (provider: { provide?: unknown }) => provider.provide === GRAPHQL_MODULE_OPTIONS,
    );

    expect(optionsProvider.useValue).toMatchObject({
      introspection: true,
      playground: true,
    });
  });
});
