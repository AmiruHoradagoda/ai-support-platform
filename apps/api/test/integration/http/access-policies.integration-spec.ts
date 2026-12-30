import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { AuthService } from '@thallesp/nestjs-better-auth';
import { ROLES } from '../../../src/auth/types/role';
import type { Role } from '../../../src/auth/types/role';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../../../src/app.module';
import { PrismaService } from '../../../src/prisma/prisma.service';
import { configureApplication } from '../../../src/configure-app';
import {
  SecurityProbeController,
  PublicPolicyController,
} from '../../fixtures/security-probe.controller';
import { BodyProbeController } from '../../fixtures/body-probe.controller';

// Real HTTP routes and guards, with mocked sessions and database reads.
// Real cookie/password/database behavior is tested in auth-runtime.test.cjs.
describe('API access policies (e2e)', () => {
  let app: INestApplication<App>;
  const prisma = { $queryRaw: jest.fn(), user: { findUnique: jest.fn() } };
  let getSession: jest.SpyInstance;
  const profile = {
    id: '00000000-0000-4000-8000-000000000001',
    name: 'Customer',
    email: 'customer@example.invalid',
    role: ROLES.CUSTOMER,
    active: true,
  };

  function authenticate(role: Role = ROLES.CUSTOMER) {
    getSession.mockResolvedValue({
      user: { id: profile.id, role },
      session: {},
    });
  }

  beforeEach(async () => {
    prisma.$queryRaw.mockReset();
    prisma.user.findUnique.mockReset();
    prisma.user.findUnique.mockResolvedValue(profile);
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [
        SecurityProbeController,
        BodyProbeController,
        PublicPolicyController,
      ],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();

    app = moduleFixture.createNestApplication({ bodyParser: false });
    configureApplication(app);
    await app.init();
    // Replace only session resolution: real application guards and database
    // profile projection still execute in their production order.
    getSession = jest.spyOn(app.get(AuthService).api, 'getSession');
    getSession.mockResolvedValue(null);
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await app?.close();
  });

  // Public endpoints
  it('GET / allows anonymous access', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('GET /health allows anonymous access', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({ status: 'ok', service: 'api' });
  });

  it('GET /health/ready returns 200 when the database is available', async () => {
    prisma.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);
    await request(app.getHttpServer()).get('/health/ready').expect(200);
  });

  // Current-user endpoint
  it('GET /users/me returns 401 for an anonymous caller', async () => {
    await request(app.getHttpServer()).get('/users/me').expect(401);
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it('GET /users/me returns an active profile with one database lookup', async () => {
    authenticate();
    await request(app.getHttpServer())
      .get('/users/me')
      .expect(200)
      .expect(profile);
    expect(prisma.user.findUnique).toHaveBeenCalledTimes(1);
  });

  it('GET /users/me returns 403 for a disabled user with a session', async () => {
    authenticate();
    prisma.user.findUnique.mockResolvedValue({ ...profile, active: false });
    await request(app.getHttpServer()).get('/users/me').expect(403);
  });

  // Role checks must use the current database role, even if the session is older.
  it('rejects a current CUSTOMER even when the session says ADMIN', async () => {
    authenticate(ROLES.ADMIN);
    await request(app.getHttpServer())
      .get('/testing/security/admin')
      .expect(403);
  });

  it('allows a current ADMIN even when the session says CUSTOMER', async () => {
    authenticate(ROLES.CUSTOMER);
    prisma.user.findUnique.mockResolvedValue({ ...profile, role: ROLES.ADMIN });
    await request(app.getHttpServer())
      .get('/testing/security/admin')
      .expect(200);
  });

  // Both controller/method combinations must fail closed, with or without login.
  it.each([
    ['/testing/security/conflict', false],
    ['/testing/security/conflict', true],
    ['/testing/public-policy', false],
    ['/testing/public-policy', true],
  ] as const)(
    'GET %s returns 403 for conflicting policy (authenticated=%s)',
    async (path, authenticated) => {
      if (authenticated) authenticate();
      await request(app.getHttpServer()).get(path).expect(403);
    },
  );
});
