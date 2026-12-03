export function graphqlSecurityOptions(nodeEnv: string | undefined) {
  const production = nodeEnv === 'production';
  return { introspection: !production, playground: !production };
}