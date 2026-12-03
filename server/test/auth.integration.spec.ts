import { INestApplication } from "@nestjs/common";
import { PrismaService } from "../src/prisma/prisma.service";
import { resetTestDatabase } from "./reset-test-database";
import { CreateApplicationInput } from "../src/applications/dto/create-application.input";
import { createTestApp, makeGql, registerUser } from "./helpers/test-app";

describe('auth', () => {

    let app: INestApplication;
    let prisma: PrismaService;
    let gql: ReturnType<typeof makeGql>;

    

    const APPLICATION = `mutation ($input: CreateApplicationInput!) {
  createApplication(input: $input) {id}
}`;

    const UPDATE_APPLICATION = `mutation ($input: UpdateApplicationInput!) {
  updateApplication(input: $input) { id companyName }
}`;
    const DELETE_APPLICATION = `mutation ($id: ID!) {
  deleteApplication(id: $id) { id }
}`;

    const READAPPLICATION = `query ($id:ID!)
{
    application(id :$id) {id,userId}
}`;
    const READAPPLICATIONS = `query { applications { id userId } }`;
    const READ_STATS = `query { stats { total byStatus { status count } } }`;



    const createApplication = async (input: CreateApplicationInput, token: string): Promise<string> => {
        const response = await gql(APPLICATION, {
            input
        }, token);
        const id = response.body?.data?.createApplication?.id;
        if (!id) {
            throw new Error(
                `create application failed: ${JSON.stringify(response.body.errors ?? response.body)}`,
            );
        }
        return id;
    };

    const deleteApplication = async (id: string) => {
        const response = await gql(DELETE_APPLICATION, { id: id });
        return response;
    }

    beforeAll(async () => {
         ({ app, prisma } = await createTestApp());
         gql = makeGql(app);
    });

    beforeEach(async () => {
        await resetTestDatabase(prisma);
    });

    afterAll(async () => {
        await app.close();
    });

    const guarded: [string, string, object][] = [
        ['applications', READAPPLICATIONS, {}],
        ['application', READAPPLICATION, { id: '00000000-0000-0000-0000-000000000000' }],
        ['stats', READ_STATS, {}],
        ['createApplication', APPLICATION, { input: { companyName: 'X', jobRole: 'Y' } }],
        ['updateApplication', UPDATE_APPLICATION, { input: { id: '00000000-0000-0000-0000-000000000000', companyName: 'Z' } }],
        ['deleteApplication', DELETE_APPLICATION, { id: '00000000-0000-0000-0000-000000000000' }],
    ];

    it.each(guarded)('%s without a token is rejected', async (name, query, variables) => {
        const res = await gql(query, variables);
        expect(res.body.errors).toBeDefined();
        expect(res.body.errors[0].extensions.code).toBe('UNAUTHENTICATED');
        expect(res.body.data?.[name] ?? null).toBeNull();
        expect(await prisma.application.count()).toEqual(0);
    });

    it('test delete an exisiting application without token', async () => {
        const user = await registerUser(gql,'user@gmail.com');
        const application = await createApplication(
            { companyName: 'userA Company', jobRole: 'userA Role' },
            user
        );
        await deleteApplication(application);
        expect(await prisma.application.count()).toEqual(1);
        expect(await prisma.application.findFirst({where : {id:application}})).not.toBeNull();

    });

});