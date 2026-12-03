import { INestApplication } from "@nestjs/common";
import { configureApp } from "../src/app.setup";
import { createTestApp } from "./helpers/test-app";
import * as request from 'supertest';



describe('CORS', () => {
let app: INestApplication;


  beforeAll(async () => {
  ({ app } = await createTestApp((a) => configureApp(a, ['http://allowed.example'])));
});

afterAll(async () => { await app.close(); });

  it('allows configured origin', async () => {
    const ok = await request(app.getHttpServer()).options('/graphql')
      .set('Origin', 'http://allowed.example').set('Access-Control-Request-Method', 'POST');
    expect(ok.headers['access-control-allow-origin']).toBe('http://allowed.example');
  });

  it('rejects other origins', async () => {
    const other = await request(
      app.getHttpServer(),
    )
      .options('/graphql')
      .set('Origin', 'http://evil.example')
      .set(
        'Access-Control-Request-Method',
        'POST',
      );

    expect(
      other.headers['access-control-allow-origin'],
    ).toBeUndefined();
  });
});