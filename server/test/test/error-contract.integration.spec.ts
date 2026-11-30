import { INestApplication } from '@nestjs/common';
import { PrismaService } from '../../src/prisma/prisma.service';
import { createTestApp, makeGql, registerUser } from '../helpers/test-app';
import { resetTestDatabase } from '../reset-test-database';


describe('error contract over HTTP', () => {
  let app: INestApplication; let prisma: PrismaService; let gql: ReturnType<typeof makeGql>;
  beforeAll(async () => { ({ app, prisma } = await createTestApp()); gql = makeGql(app); });
  beforeEach(async () => { await resetTestDatabase(prisma); });
  afterEach(() => { jest.restoreAllMocks(); });
  afterAll(async () => { await app.close(); });

  it('an unexpected failure shows nothing from inside the server', async () => {
    const token = await registerUser(gql, 'contract@example.com');
    jest.spyOn(prisma.application, 'findMany').mockRejectedValueOnce(new Error('database is down at D:\\x\\secret.ts'));
    const res = await gql(`query { applications { id } }`, {}, token);
    expect(res.body.errors?.[0]?.message).toBe('Internal server error');
    expect(res.body.errors?.[0]?.extensions?.code).toBe('INTERNAL_SERVER_ERROR');
    const text = JSON.stringify(res.body);
    for (const leak of ['database is down', 'D:\\', 'secret.ts', 'stacktrace', 'originalError']) {
      expect(text).not.toContain(leak);
    }
  });

  it('a non-record-not-found update failure remains an internal server error', async () => {
    const token = await registerUser(gql, 'update-error@example.com');
    const created = await gql(
      `mutation ($input: CreateApplicationInput!) { createApplication(input: $input) { id } }`,
      { input: { companyName: 'C', jobRole: 'R' } },
      token,
    );
    const failure = Object.assign(new Error('boom'), { code: 'P2002' });
    jest.spyOn(prisma.application, 'update').mockRejectedValueOnce(failure);

    const res = await gql(
      `mutation ($input: UpdateApplicationInput!) { updateApplication(input: $input) { id } }`,
      { input: { id: created.body.data.createApplication.id, companyName: 'Changed' } },
      token,
    );

    expect(res.body.errors?.[0]?.extensions?.code).toBe('INTERNAL_SERVER_ERROR');
    expect(res.body.errors?.[0]?.message).toBe('Internal server error');
  });

  it('no error ever carries a stack trace', async () => {
    const res = await gql(`query { applications { id } }`);            
    expect(res.body.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
    expect(JSON.stringify(res.body)).not.toContain('stacktrace');
  });
});