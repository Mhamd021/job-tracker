import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../src/prisma/prisma.service';
import { resetTestDatabase } from './reset-test-database';
import { createTestApp, makeGql, VALID_PASSWORD, VALID_PASSWORD2 } from './helpers/test-app';


const REGISTER = `mutation ($input: AuthInput!) { register(input: $input) { access_token } }`;

describe('registration', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let gql: ReturnType<typeof makeGql>;
  let verifier: JwtService;


  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
    gql = makeGql(app);
    verifier = app.get(JwtService);
  });

  beforeEach(async () => { await resetTestDatabase(prisma); });
  afterAll(async () => { await app.close(); });

  it('stores a bcrypt hash, not the password, and returns a token for the new user', async () => {
    const email = 'bcrypt@example.com';
    
    const res = await gql(REGISTER, { input: { email, password:VALID_PASSWORD } });
    const token = res.body?.data?.register?.access_token;

    expect(res.body.errors).toBeUndefined();
  
    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    expect(user.password).not.toEqual(VALID_PASSWORD);

    expect(user.password).toMatch(/^\$2[aby]\$\d{2}\$/);
    expect(user.password).toMatch(/^\$2[aby]\$10\$/);
    expect(await bcrypt.compare(VALID_PASSWORD, user.password)).toEqual(true);
    expect(token).toEqual(expect.any(String));
    expect(verifier.verify(token).sub).toEqual(user.id);
    expect(verifier.verify(token).email).toEqual(user.email);
  });

  it('a second registration with the same email is refused and changes nothing', async () => {
    const email = 'dup@example.com';
    const first = await gql(REGISTER, { input: { email, password: VALID_PASSWORD } });
    expect(first.body.errors).toBeUndefined();
    const before = await prisma.user.findUniqueOrThrow({ where: { email } });

    const second = await gql(REGISTER, { input: { email, password: VALID_PASSWORD2 } });
    expect(second.body.errors).toBeDefined();
    expect(second.body.data).toBeNull();

    expect(second.body.errors[0].message).toBe('Email already in use');
    expect(second.body.errors[0]?.extensions?.code).toBe('INTERNAL_SERVER_ERROR');

    expect(await prisma.user.count({ where: { email } })).toEqual(1);

    const user = await prisma.user.findFirstOrThrow({ where: { email } });
    expect(before.password).toEqual(user.password);
  });

  it('two simultaneous registrations with the same email create exactly one user', async () => {
    const email = 'race@example.com';
    const passwords = [VALID_PASSWORD, VALID_PASSWORD2];
    const responses = await Promise.all(
      passwords.map((password) => gql(REGISTER, { input: { email, password } })),
    );
    const tokenOf = (r: { body: any }): string | undefined =>
      r.body?.data?.register?.access_token;

    expect(responses.filter((r) => tokenOf(r))).toHaveLength(1);
    const winnerIndex = responses.findIndex((r) => tokenOf(r));
    const loserIndex = 1 - winnerIndex;
    const winners = responses.filter((r) => tokenOf(r));
    expect(winners.length).toBe(1);
    expect(responses[loserIndex].body.errors).toBeDefined();

    expect(await prisma.user.count({ where: { email } })).toEqual(1);
    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    expect(await bcrypt.compare(passwords[winnerIndex], user.password)).toBe(true);
    expect(await bcrypt.compare(passwords[loserIndex], user.password)).toBe(false);

    expect(verifier.verify(tokenOf(responses[winnerIndex])!).sub).toEqual(user.id);
  });

  it('the loser of a simultaneous registration gets "Email already in use"', async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const email = `race-${attempt}@example.com`;
      const responses = await Promise.all(
        [VALID_PASSWORD, VALID_PASSWORD2].map((password) =>
          gql(REGISTER, { input: { email, password } }),
        ),
      );
      const losers = responses.filter((r) => !r.body?.data?.register?.access_token);

      expect(losers.length).toBe(1);
      expect(losers[0].body?.errors?.[0]?.message).toBe('Email already in use');
    }
  });

  it(' the same email in another letter case is refused', async () => {
    await gql(REGISTER, { input: { email: 'A@Example.com', password: 'Test-Password-1!' } });
    const second = await gql(REGISTER, { input: { email: 'a@example.com', password: 'Test-password-1!' } });
    expect(second.body.errors).toBeDefined();
    expect(await prisma.user.count()).toEqual(1);
  });


  it('the registration response has no password or hash anywhere', async () => {
    const response = await gql(REGISTER, { input: { email: 'check@Example.com', password: VALID_PASSWORD} });
    const register = response.body?.data?.register;
    expect(register?.access_token).not.toBeNull();
    expect(Object.keys(register)).toHaveLength(1);
    expect(register.access_token).toEqual(expect.any(String))
  });

  it('no output type of the schema exposes a password field', async () => {
    const res = await gql(`query { __schema { types { name fields { name } } } }`);
    expect(res.body.errors).toBeUndefined();
    const exposing = res.body.data.__schema.types
      .filter((t: { fields: { name: string }[] | null }) => t.fields?.some((f) => f.name === 'password'))
      .map((t: { name: string }) => t.name);
    expect(exposing).toEqual([]);
  });

  it('the token returned by register expires 7 days after it is issued', async () => {
    const res = await gql(REGISTER, {
      input: { email: 'exp@example.com', password: VALID_PASSWORD },
    });
    const token = res.body.data.register.access_token;
    const decoded = verifier.decode(token) as { iat: number; exp: number };
    expect(decoded.exp - decoded.iat).toBe(7 * 24 * 60 * 60);
  });

 

  it('a malformed email is refused', async () => {

    const false_email = await gql(REGISTER, { input: { email: 'not an email', password:VALID_PASSWORD } });
    expect(false_email.body.errors).toBeDefined();
    expect(false_email.body.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
    expect(await prisma.user.count({ where: { email: 'not an email' } })).toEqual(0);
  });

  it(' an empty password is refused', async () => {

    const empty_password = await gql(REGISTER, { input: { email: 'email@gmail.com', password: '' } });
    expect(empty_password.body.errors).toBeDefined();
    expect(empty_password.body.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
    expect(await prisma.user.count({ where: { email: 'email@gmail.com' } })).toEqual(0);
  });

it('a password of exactly 72 bytes is accepted and every byte counts', async () => {
  const password = 'A1!' + 'a'.repeat(68) + 'X';          // 72 bytes
  const res = await gql(REGISTER, { input: { email: 'edge72@example.com', password } });
  expect(res.body.errors).toBeUndefined();
  const user = await prisma.user.findUniqueOrThrow({ where: { email: 'edge72@example.com' } });
  expect(Buffer.byteLength(password)).toBe(72);
  expect(await bcrypt.compare(password, user.password)).toBe(true);
  expect(await bcrypt.compare('A1!' + 'a'.repeat(68) + 'Y', user.password)).toBe(false);
});

it.each([
  { label: 'refused: 38 characters but 73 bytes', password: 'A1!' + 'é'.repeat(35), accepted: false },
  { label: 'accepted: 37 characters and 71 bytes', password: 'A1!' + 'é'.repeat(34), accepted: true },
])('the limit counts bytes, not characters ($label)', async ({ password, accepted }) => {
  const res = await gql(REGISTER, { input: { email: 'bytes@example.com', password } });
  expect(Boolean(res.body.errors)).toBe(!accepted);
});

  it('stores the email trimmed and in lowercase', async () => {
    const res = await gql(REGISTER, {
      input: { email: '  Mixed.Case@Example.COM  ', password: VALID_PASSWORD},
    });
    expect(res.body.errors).toBeUndefined();
    const users = await prisma.user.findMany();
    expect(users.map((u) => u.email)).toEqual(['mixed.case@example.com']);
  });

  it.each([
    ['upper case', 'DUP@EXAMPLE.COM'],
    ['mixed case', 'Dup@Example.com'],
    ['surrounding spaces', '  dup@example.com  '],
  ])('a duplicate differing only by %s is refused', async (_label, second) => {
    const first = await gql(REGISTER, {
      input: { email: 'dup@example.com', password: VALID_PASSWORD },
    });
    expect(first.body.errors).toBeUndefined();
    const before = await prisma.user.findUniqueOrThrow({ where: { email: 'dup@example.com' } });

    const res = await gql(REGISTER, { input: { email: second, password: VALID_PASSWORD2 } });
    expect(res.body.errors?.[0]?.message).toBe('Email already in use');
    expect(await prisma.user.count()).toBe(1);
    const after = await prisma.user.findUniqueOrThrow({ where: { email: 'dup@example.com' } });
    expect(after.password).toEqual(before.password);
  });

  it.each([
    { label: 'too short', password: 'Abcde1@' },
    { label: 'no upper case', password: 'abcdefg1@' },
    { label: 'no lower case', password: 'ABCDEFG1@' },
    { label: 'no digit', password: 'Abcdefg@' },
    { label: 'no special char', password: 'Abcdefg12' },
    { label: '73 bytes', password: 'A1!' + 'a'.repeat(70) },
  ])('password is refused when it is $label', async ({ password }) => {
    const res = await gql(REGISTER, { input: { email: 'weak@example.com', password } });  
    expect(res.body.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
    expect(await prisma.user.count()).toBe(0);
    expect(JSON.stringify(res.body)).not.toContain(password);
  });

});