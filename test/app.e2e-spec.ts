import { randomUUID } from 'crypto';
import { existsSync, unlinkSync } from 'fs';
import type { Server } from 'node:http';
import { tmpdir } from 'os';
import { join } from 'path';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';

function uniqueSqlitePath(): string {
  return join(tmpdir(), `nest-e2e-${randomUUID()}.sqlite`);
}

/** Narrow Nest's `getHttpServer()` for supertest (avoids `any` under default `INestApplication`). */
function listeningServer(app: INestApplication): Server {
  return app.getHttpServer() as Server;
}

type LoginBody = {
  access_token: string;
};

type CookieBody = {
  id: number;
  name: string;
};

type CookieJarBody = {
  total: number;
  cookies: Array<{
    id: number;
    name: string;
    userId: number;
    userEmail: string;
  }>;
};

type ErrorBody = {
  statusCode: number;
  message: string;
  path?: string;
};

describe('AppController (e2e)', () => {
  let app: INestApplication;
  let sqlitePath: string;

  beforeAll(() => {
    process.env.JWT_SECRET ??=
      'e2e-test-jwt-secret-use-a-long-random-string-in-production';
  });

  beforeEach(async () => {
    sqlitePath = uniqueSqlitePath();
    process.env.SQLITE_PATH = sqlitePath;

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
    if (sqlitePath && existsSync(sqlitePath)) {
      unlinkSync(sqlitePath);
    }
  });

  it('/ (GET)', () => {
    return request(listeningServer(app))
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });
});

describe('Cookies (e2e)', () => {
  let app: INestApplication;
  let sqlitePath: string;

  beforeAll(() => {
    process.env.JWT_SECRET ??=
      'e2e-test-jwt-secret-use-a-long-random-string-in-production';
  });

  beforeEach(async () => {
    sqlitePath = uniqueSqlitePath();
    process.env.SQLITE_PATH = sqlitePath;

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
    if (sqlitePath && existsSync(sqlitePath)) {
      unlinkSync(sqlitePath);
    }
  });

  it('rejects cookies without bearer token', () => {
    return request(listeningServer(app)).get('/cookies').expect(401);
  });

  it('signup → login → cookies CRUD with ownership', async () => {
    const agent = request(listeningServer(app));
    const email = `u-${Date.now()}@example.com`;
    const password = 'long-enough-password';

    await agent.post('/auth/signup').send({ email, password }).expect(201);

    const loginRes = await agent
      .post('/auth/login')
      .send({ email, password })
      .expect(200);

    const loginBody = loginRes.body as LoginBody;
    const token = loginBody.access_token;
    expect(token).toBeDefined();

    const createRes = await agent
      .post('/cookies')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'chocolate-chip' })
      .expect(201);

    const createdCookie = createRes.body as CookieBody;
    expect(createdCookie.name).toBe('chocolate-chip');
    expect(createdCookie.id).toEqual(expect.any(Number));

    const listRes = await agent
      .get('/cookies')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const listedCookies = listRes.body as CookieBody[];
    expect(listedCookies).toHaveLength(1);
    expect(listedCookies[0].name).toBe('chocolate-chip');

    const id = createdCookie.id;

    const oneRes = await agent
      .get(`/cookies/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const oneCookie = oneRes.body as CookieBody;
    expect(oneCookie.name).toBe('chocolate-chip');

    await agent
      .patch(`/cookies/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'oatmeal' })
      .expect(200)
      .expect((res) => {
        const updated = res.body as CookieBody;
        expect(updated.name).toBe('oatmeal');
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
        expect(res.body as ErrorBody).toMatchObject({
          statusCode: 404,
          message: 'Cookie not found',
          path: `/cookies/${id}`,
        });
      });
  });

  it('returns 404 when accessing another user cookie by id', async () => {
    const agent = request(listeningServer(app));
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

    const loginBodyA = loginA.body as LoginBody;
    const tokenA = loginBodyA.access_token;

    const createRes = await agent
      .post('/cookies')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'secret-cookie' })
      .expect(201);

    const createdA = createRes.body as CookieBody;
    const cookieId = createdA.id;

    await agent
      .post('/auth/signup')
      .send({ email: emailB, password })
      .expect(201);

    const loginB = await agent
      .post('/auth/login')
      .send({ email: emailB, password })
      .expect(200);

    const loginBodyB = loginB.body as LoginBody;
    const tokenB = loginBodyB.access_token;

    await agent
      .get(`/cookies/${cookieId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404)
      .expect((res) => {
        expect(res.body as ErrorBody).toMatchObject({
          statusCode: 404,
          message: 'Cookie not found',
        });
      });
  });
});

describe('Cookie jar (e2e)', () => {
  let app: INestApplication;
  let sqlitePath: string;

  beforeAll(() => {
    process.env.JWT_SECRET ??=
      'e2e-test-jwt-secret-use-a-long-random-string-in-production';
  });

  beforeEach(async () => {
    sqlitePath = uniqueSqlitePath();
    process.env.SQLITE_PATH = sqlitePath;
    process.env.BOOTSTRAP_ADMIN_EMAIL = 'admin@e2e.test';
    process.env.BOOTSTRAP_ADMIN_PASSWORD = 'long-admin-password';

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
    delete process.env.BOOTSTRAP_ADMIN_EMAIL;
    delete process.env.BOOTSTRAP_ADMIN_PASSWORD;
    await app.close();
    if (sqlitePath && existsSync(sqlitePath)) {
      unlinkSync(sqlitePath);
    }
  });

  it('rejects cookie-jar without bearer token', () => {
    return request(listeningServer(app)).get('/cookie-jar').expect(401);
  });

  it('returns 403 for non-admin user', async () => {
    const agent = request(listeningServer(app));
    const email = `user-${Date.now()}@example.com`;
    const password = 'long-enough-password';

    await agent.post('/auth/signup').send({ email, password }).expect(201);
    const loginRes = await agent
      .post('/auth/login')
      .send({ email, password })
      .expect(200);

    const userLoginBody = loginRes.body as LoginBody;
    await agent
      .get('/cookie-jar')
      .set('Authorization', `Bearer ${userLoginBody.access_token}`)
      .expect(403)
      .expect((res) => {
        expect(res.body as ErrorBody).toMatchObject({
          statusCode: 403,
          message: 'Insufficient role',
        });
      });
  });

  it('admin sees aggregate of all cookies', async () => {
    const agent = request(listeningServer(app));
    const userEmail = `baker-${Date.now()}@example.com`;
    const password = 'long-enough-password';

    await agent
      .post('/auth/signup')
      .send({ email: userEmail, password })
      .expect(201);

    const userLogin = await agent
      .post('/auth/login')
      .send({ email: userEmail, password })
      .expect(200);

    const bakerLoginBody = userLogin.body as LoginBody;
    const userToken = bakerLoginBody.access_token;

    await agent
      .post('/cookies')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'snickerdoodle' })
      .expect(201);

    const adminLogin = await agent
      .post('/auth/login')
      .send({
        email: 'admin@e2e.test',
        password: 'long-admin-password',
      })
      .expect(200);

    const adminLoginBody = adminLogin.body as LoginBody;
    expect(adminLoginBody.access_token).toBeDefined();

    const jarRes = await agent
      .get('/cookie-jar')
      .set('Authorization', `Bearer ${adminLoginBody.access_token}`)
      .expect(200);

    const jarBody = jarRes.body as CookieJarBody;
    expect(jarBody.total).toBe(1);
    expect(jarBody.cookies).toHaveLength(1);
    const jarEntry = jarBody.cookies[0];
    expect(jarEntry.name).toBe('snickerdoodle');
    expect(jarEntry.userEmail).toBe(userEmail);
    expect(jarEntry.id).toEqual(expect.any(Number));
    expect(jarEntry.userId).toEqual(expect.any(Number));
  });
});
