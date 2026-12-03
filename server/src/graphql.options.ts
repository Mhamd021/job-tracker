export function graphqlSecurityOptions(nodeEnv: string | undefined) {
  const enabled = nodeEnv === 'development' || nodeEnv === 'test';
  return { introspection: enabled, playground: enabled };
}