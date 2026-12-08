import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../src/prisma/prisma.service';
import { resetTestDatabase } from './reset-test-database';
import { createTestApp, makeGql, registerUser } from './helpers/test-app';

const CREATE = `mutation ($input: CreateApplicationInput!) { createApplication(input: $input) { id } }`;
const UPDATE = `mutation ($input: UpdateApplicationInput!) { updateApplication(input: $input) { id } }`;
const longText = (n: number) => 'a'.repeat(n);

describe('application input validation', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let gql: ReturnType<typeof makeGql>;

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
    gql = makeGql(app);
  });
  beforeEach(async () => { await resetTestDatabase(prisma); });
  afterAll(async () => { await app.close(); });

 
  const refusedCreate = [
    { label: 'an empty company name', input: { companyName: '', jobRole: 'R' } },
    { label: 'a whitespace-only job role', input: { companyName: 'C', jobRole: '   ' } },
    { label: 'a 201-character company name', input: { companyName: longText(201), jobRole: 'R' } },
    { label: 'a 201-character job role', input: { companyName: 'C', jobRole: longText(201) } },
    { label: 'a control character in the company name', input: { companyName: 'Ac\u0007me', jobRole: 'R' } },
    { label: 'a null status', input: { companyName: 'C', jobRole: 'R', status: null } },
    { label: 'a javascript: URL', input: { companyName: 'C', jobRole: 'R', companyUrl: 'javascript:alert(1)' } },
    { label: 'a mixed-case JavaScript: URL', input: { companyName: 'C', jobRole: 'R', companyUrl: 'JaVaScRiPt:alert(1)' } },
    { label: 'a data: URL', input: { companyName: 'C', jobRole: 'R', companyUrl: 'data:text/html,x' } },
    { label: 'a URL without a host', input: { companyName: 'C', jobRole: 'R', companyUrl: 'https://' } },
    { label: 'a URL with a space', input: { companyName: 'C', jobRole: 'R', companyUrl: 'https://exa mple.com' } },
    { label: 'a URL with credentials', input: { companyName: 'C', jobRole: 'R', companyUrl: 'https://user:pass@example.com' } },
    { label: 'an ftp URL', input: { companyName: 'C', jobRole: 'R', companyUrl: 'ftp://example.com' } },
    { label: 'a 2049-character URL', input: { companyName: 'C', jobRole: 'R', companyUrl: 'https://example.com/' + longText(2029) } },
    { label: 'notes of 5001 characters', input: { companyName: 'C', jobRole: 'R', notes: longText(5001) } },
  ];

  it.each(refusedCreate)('create is refused for $label', async ({ input }) => {
    const token = await registerUser(gql, 'create@example.com');
    const res = await gql(CREATE, { input }, token);
    expect(res.body.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
    expect(await prisma.application.count()).toBe(0);
  });

  it('rejects an invalid status enum before resolving applications', async () => {
    const token = await registerUser(gql, 'invalid-status@example.com');
    const res = await gql(
      `query { applications(status: "BANANA") { id } }`,
      {},
      token,
    );

    expect(res.body.errors?.[0]?.extensions?.code).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(res.body.errors?.[0]?.message).toBe(
      'Enum "Status" cannot represent non-enum value: "BANANA".',
    );
    expect(res.body.data).toBeUndefined();
  });

  it('create trims the names before storing them', async () => {
    const token = await registerUser(gql, 'trim@example.com');
    const res = await gql(CREATE, { input: { companyName: '  Acme  ', jobRole: '  Dev  ' } }, token);
    expect(res.body.errors).toBeUndefined();
    const row = await prisma.application.findFirstOrThrow();
    expect(row.companyName).toBe('Acme');
    expect(row.jobRole).toBe('Dev');
  });

  it('create accepts exactly 200 characters and 5000 characters of notes', async () => {
    const token = await registerUser(gql, 'edge@example.com');
    const res = await gql(CREATE, {
      input: { companyName: longText(200), jobRole: longText(200), notes: longText(5000) },
    }, token);
    expect(res.body.errors).toBeUndefined();
    expect(await prisma.application.count()).toBe(1);
  });

  it.each(['https://example.com/jobs/1', 'HTTP://EXAMPLE.COM', 'http://localhost:3000/x'])(
    'create accepts the URL %s',
    async (companyUrl) => {
      const token = await registerUser(gql, 'url@example.com');
      const res = await gql(CREATE, { input: { companyName: 'C', jobRole: 'R', companyUrl } }, token);
      expect(res.body.errors).toBeUndefined();
      expect(await prisma.application.count()).toBe(1);
    },
  );

  it('an empty url and empty notes are stored as null, and omitted fields use the defaults', async () => {
    const token = await registerUser(gql, 'empty@example.com');
    await gql(CREATE, { input: { companyName: 'A', jobRole: 'R', companyUrl: '', notes: '   ' } }, token);
    await gql(CREATE, { input: { companyName: 'B', jobRole: 'R' } }, token);
    const rows = await prisma.application.findMany({ orderBy: { companyName: 'asc' } });
    expect(rows.map((r) => [r.companyUrl, r.notes, r.status])).toEqual([
      [null, null, 'APPLIED'],
      [null, null, 'APPLIED'],
    ]);
  });

  it('a refused create does not echo the submitted text', async () => {
    const token = await registerUser(gql, 'echo@example.com');
    const secret = 'javascript:steal-this-marker';
    const res = await gql(CREATE, { input: { companyName: 'C', jobRole: 'R', companyUrl: secret } }, token);
    expect(res.body.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
    expect(JSON.stringify(res.body)).not.toContain(secret);
  });

 
  const seedRow = async () => {
    const token = await registerUser(gql, 'update@example.com');
    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'update@example.com' } });
    const row = await prisma.application.create({
      data: {
        userId: user.id, companyName: 'Original', jobRole: 'Role',
        companyUrl: 'https://example.com', notes: 'Keep me',
      },
    });
    return { token, row };
  };

  const refusedUpdate = [
    { label: 'a null company name', patch: { companyName: null } },
    { label: 'a null job role', patch: { jobRole: null } },
    { label: 'a null status', patch: { status: null } },
    { label: 'an empty company name', patch: { companyName: '' } },
    { label: 'a javascript: URL', patch: { companyUrl: 'javascript:alert(1)' } },
    { label: 'notes of 5001 characters', patch: { notes: longText(5001) } },
    { label: 'no field to change', patch: {} },
    { label: 'an id that is not a UUID', patch: { id: 'not-a-uuid', companyName: 'x' } },
  ];

  it.each(refusedUpdate)('update is refused for $label and changes nothing', async ({ patch }) => {
    const { token, row } = await seedRow();
    const res = await gql(UPDATE, { input: { id: row.id, ...patch } }, token);
    expect(res.body.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
    const after = await prisma.application.findUniqueOrThrow({ where: { id: row.id } });
    expect(after).toEqual(row);
  });

  it('update with null notes clears the notes and nothing else', async () => {
    const { token, row } = await seedRow();
    const res = await gql(UPDATE, { input: { id: row.id, notes: null } }, token);
    expect(res.body.errors).toBeUndefined();
    const after = await prisma.application.findUniqueOrThrow({ where: { id: row.id } });
    expect([after.notes, after.companyUrl, after.companyName]).toEqual([null, 'https://example.com', 'Original']);
  });

  it.each([
    { label: 'a null url', patch: { companyUrl: null } },
    { label: 'an empty url', patch: { companyUrl: '' } },
  ])('update with $label clears the url', async ({ patch }) => {
    const { token, row } = await seedRow();
    const res = await gql(UPDATE, { input: { id: row.id, ...patch } }, token);
    expect(res.body.errors).toBeUndefined();
    const after = await prisma.application.findUniqueOrThrow({ where: { id: row.id } });
    expect([after.companyUrl, after.notes]).toEqual([null, 'Keep me']);
  });

  it('update trims, changes the status, and leaves omitted fields alone', async () => {
    const { token, row } = await seedRow();
    const res = await gql(UPDATE, { input: { id: row.id, companyName: '  New  ', status: 'INTERVIEW' } }, token);
    expect(res.body.errors).toBeUndefined();
    const after = await prisma.application.findUniqueOrThrow({ where: { id: row.id } });
    expect([after.companyName, after.status, after.jobRole, after.notes]).toEqual(['New', 'INTERVIEW', 'Role', 'Keep me']);
  });

  it('a status change records one event and updates updatedAt', async () => {
    const { token, row } = await seedRow();
    const oldUpdatedAt = new Date('2000-01-01T00:00:00.000Z');
    await prisma.application.update({
      where: { id: row.id },
      data: { updatedAt: oldUpdatedAt },
    });

    const res = await gql(UPDATE, { input: { id: row.id, status: 'INTERVIEW' } }, token);

    expect(res.body.errors).toBeUndefined();
    const after = await prisma.application.findUniqueOrThrow({ where: { id: row.id } });
    const history = await prisma.statusHistory.findMany({ where: { applicationId: row.id } });
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({ fromStatus: 'APPLIED', toStatus: 'INTERVIEW' });
    expect(after.updatedAt.getTime()).toBeGreaterThan(oldUpdatedAt.getTime());
  });

  it('a notes-only edit does not record a status event', async () => {
    const { token, row } = await seedRow();

    const res = await gql(UPDATE, { input: { id: row.id, notes: 'Updated notes' } }, token);

    expect(res.body.errors).toBeUndefined();
    expect(await prisma.statusHistory.count({ where: { applicationId: row.id } })).toBe(0);
  });

  it('an update to the current status does not record a status event', async () => {
    const { token, row } = await seedRow();

    const res = await gql(UPDATE, {
      input: { id: row.id, status: 'APPLIED', notes: 'Still applied' },
    }, token);

    expect(res.body.errors).toBeUndefined();
    expect(await prisma.statusHistory.count({ where: { applicationId: row.id } })).toBe(0);
  });

  it('another user cannot change status or create a history event', async () => {
    const { row } = await seedRow();
    const stranger = await registerUser(gql, 'status-stranger@example.com');

    const res = await gql(UPDATE, { input: { id: row.id, status: 'INTERVIEW' } }, stranger);

    expect(res.body.errors?.[0]?.extensions?.code).toBe('NOT_FOUND');
    expect(await prisma.statusHistory.count({ where: { applicationId: row.id } })).toBe(0);
    const unchanged = await prisma.application.findUniqueOrThrow({ where: { id: row.id } });
    expect(unchanged.status).toBe('APPLIED');
  });

  it('two concurrent status changes: one wins and the other gets a conflict', async () => {
    const { token, row } = await seedRow();

    let arrived = 0;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const originalFindFirst = prisma.application.findFirst.bind(prisma.application);
    const findFirstSpy = jest.spyOn(prisma.application, 'findFirst');
    findFirstSpy.mockImplementation((...args) =>
      originalFindFirst(...args).then(async (result) => {
        arrived += 1;
        if (arrived === 2) release();
        await gate;
        return result;
      }) as ReturnType<typeof originalFindFirst>,
    );

    let responses: Awaited<ReturnType<typeof gql>>[];
    try {
      responses = await Promise.all([
        gql(UPDATE, { input: { id: row.id, status: 'INTERVIEW' } }, token),
        gql(UPDATE, { input: { id: row.id, status: 'OFFER' } }, token),
      ]);
    } finally {
      findFirstSpy.mockRestore();
    }

    expect(arrived).toBe(2);
    const successes = responses.filter((response) => response.body.errors === undefined);
    const failures = responses.filter((response) => response.body.errors !== undefined);
    expect(successes).toHaveLength(1);
    expect(failures).toHaveLength(1);
    expect(failures[0].body.errors[0].extensions.code).toBe('CONFLICT');

    const history = await prisma.statusHistory.findMany({ where: { applicationId: row.id } });
    expect(history).toHaveLength(1);
    expect(history[0].fromStatus).toBe('APPLIED');
    expect(['INTERVIEW', 'OFFER']).toContain(history[0].toStatus);
    const application = await prisma.application.findUniqueOrThrow({ where: { id: row.id } });
    expect(application.status).toBe(history[0].toStatus);
  });

  it('an update for another user\'s valid id answers like an unknown id (validation does not leak)', async () => {
    const { row } = await seedRow();
    const stranger = await registerUser(gql, 'stranger@example.com');
    const foreign = await gql(UPDATE, { input: { id: row.id, companyName: 'x' } }, stranger);
    const unknown = await gql(UPDATE, { input: { id: randomUUID(), companyName: 'x' } }, stranger);
    expect(foreign.body.errors?.[0]?.message).toEqual(unknown.body.errors?.[0]?.message);
    expect(foreign.body.errors?.[0]?.extensions?.code).toEqual(unknown.body.errors?.[0]?.extensions?.code);
  });
});