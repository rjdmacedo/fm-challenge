import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(() => {
    process.env.JWT_SECRET ??=
      'e2e-test-jwt-secret-use-a-long-random-string-in-production';
    process.env.SQLITE_PATH = ':memory:';
  });

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });
});

describe('Cookies (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(() => {
    process.env.JWT_SECRET ??=
      'e2e-test-jwt-secret-use-a-long-random-string-in-production';
    process.env.SQLITE_PATH = ':memory:';
  });

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('rejects cookies without bearer token', () => {
    return request(app.getHttpServer()).get('/cookies').expect(401);
  });

  it('signup → login → cookies CRUD with ownership', async () => {
    const agent = request(app.getHttpServer());
    const email = `u-${Date.now()}@example.com`;
    const password = 'long-enough-password';

    await agent
      .post('/auth/signup')
      .send({ email, password })
      .expect(201);

    const loginRes = await agent
      .post('/auth/login')
      .send({ email, password })
      .expect(200);

    const token = loginRes.body.access_token as string;
    expect(token).toBeDefined();

    const createRes = await agent
      .post('/cookies')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'chocolate-chip' })
      .expect(201);

    expect(createRes.body).toMatchObject({
      id: expect.any(Number),
      name: 'chocolate-chip',
    });

    const listRes = await agent
      .get('/cookies')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(listRes.body).toHaveLength(1);
    expect(listRes.body[0].name).toBe('chocolate-chip');

    const id = createRes.body.id as number;

    const oneRes = await agent
      .get(`/cookies/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(oneRes.body.name).toBe('chocolate-chip');

    await agent
      .patch(`/cookies/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'oatmeal' })
      .expect(200)
      .expect((res) => {
        expect(res.body.name).toBe('oatmeal');
      });

    await agent
      .delete(`/cookies/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(204);

    await agent
      .get(`/cookies/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(404)
      .expect((res) => {
        expect(res.body).toMatchObject({
          statusCode: 404,
          message: 'Cookie not found',
          path: `/cookies/${id}`,
        });
      });
  });

  it('returns 404 when accessing another user cookie by id', async () => {
    const agent = request(app.getHttpServer());
    const ts = Date.now();
    const emailA = `a-${ts}@example.com`;
    const emailB = `b-${ts}@example.com`;
    const password = 'long-password-here';

    await agent
      .post('/auth/signup')
      .send({ email: emailA, password })
      .expect(201);

    const loginA = await agent
      .post('/auth/login')
      .send({ email: emailA, password })
      .expect(200);

    const tokenA = loginA.body.access_token as string;

    const createRes = await agent
      .post('/cookies')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'secret-cookie' })
      .expect(201);

    const cookieId = createRes.body.id as number;

    await agent
      .post('/auth/signup')
      .send({ email: emailB, password })
      .expect(201);

    const loginB = await agent
      .post('/auth/login')
      .send({ email: emailB, password })
      .expect(200);

    const tokenB = loginB.body.access_token as string;

    await agent
      .get(`/cookies/${cookieId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404)
      .expect((res) => {
        expect(res.body).toMatchObject({
          statusCode: 404,
          message: 'Cookie not found',
        });
      });
  });
});
