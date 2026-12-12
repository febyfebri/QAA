import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { SECRET_MASK } from '../src/modules/environments/environment.constants';

describe('Environments (e2e)', () => {
  let app: INestApplication;
  let createdId: string | undefined;

  beforeAll(async () => {
    process.env['SECRETS_ENCRYPTION_KEY'] ??= Buffer.alloc(32, 7).toString('base64');

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    if (createdId) {
      await request(app.getHttpServer()).delete(`/api/environments/${createdId}`);
    }
    await app.close();
  });

  it('creates, lists, updates, and masks secrets', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/environments')
      .send({
        name: 'E2E Environment',
        url: 'http://localhost:3000',
        variables: [
          { key: 'API_KEY', value: 'super-secret', type: 'secret' },
          { key: 'BASE_URL', value: 'http://localhost:3000', type: 'plain' },
        ],
        credentials: [
          { role: 'Admin', username: 'qa@example.test', password: 'password123' },
        ],
      })
      .expect(201);

    createdId = created.body.id;
    expect(created.body.variables).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ key: 'API_KEY', value: SECRET_MASK }),
        expect.objectContaining({ key: 'BASE_URL', value: 'http://localhost:3000' }),
      ]),
    );
    expect(created.body.credentials[0].password).toBe(SECRET_MASK);

    const secretVariable = created.body.variables.find(
      (item: { key: string }) => item.key === 'API_KEY',
    );
    const revealed = await request(app.getHttpServer())
      .get(`/api/environments/${createdId}/variables/${secretVariable.id}/reveal`)
      .expect(200);
    expect(revealed.body).toEqual({
      id: secretVariable.id,
      key: 'API_KEY',
      value: 'super-secret',
    });
    expect(revealed.headers['cache-control']).toBe('no-store');

    await request(app.getHttpServer())
      .get(`/api/environments/${createdId}/variables/unknown/reveal`)
      .expect(404);

    const list = await request(app.getHttpServer())
      .get('/api/environments')
      .expect(200);
    expect(list.body.some((item: { id: string }) => item.id === createdId)).toBe(true);

    const updated = await request(app.getHttpServer())
      .patch(`/api/environments/${createdId}`)
      .send({
        name: 'E2E Environment Updated',
        variables: [
          { key: 'API_KEY', value: SECRET_MASK, type: 'secret' },
        ],
        credentials: [
          {
            id: created.body.credentials[0].id,
            role: 'Admin',
            username: 'qa@example.test',
            password: SECRET_MASK,
          },
        ],
      })
      .expect(200);

    expect(updated.body.name).toBe('E2E Environment Updated');
    expect(updated.body.variables).toHaveLength(1);
    expect(updated.body.variables[0].value).toBe(SECRET_MASK);
  });
});
