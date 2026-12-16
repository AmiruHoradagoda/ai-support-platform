import { Test, TestingModule } from '@nestjs/testing';
import { Controller, Get, INestApplication } from '@nestjs/common';
import { AuthService } from '@thallesp/nestjs-better-auth';
import { Public } from '../src/auth/decorators/public.decorator';
import { Roles } from '../src/auth/decorators/roles.decorator';
import { ROLES } from '../src/auth/types/role';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { configureApplication } from '../src/configure-app';

@Controller('testing/roles')
@Roles(ROLES.ADMIN)
class RolePolicyController {
  @Get()
  restricted() {
    return { allowed: true };
  }

  @Get('conflict')
  @Public()
  conflict() {
    return { allowed: true };
  }
}

@Controller('testing/public-policy')
@Public()
class PublicPolicyController {
  @Get()
  @Roles(ROLES.ADMIN)
  conflict() {
    return { allowed: true };
  }
}

describe('AppController (e2e)', () => {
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

  beforeEach(async () => {
    prisma.$queryRaw.mockReset();
    prisma.user.findUnique.mockReset();
    prisma.user.findUnique.mockResolvedValue(profile);
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [RolePolicyController, PublicPolicyController],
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

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('/health (GET)', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({ status: 'ok', service: 'api' });
  });

  it('/health/ready is public when the database is available', async () => {
    prisma.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);
    await request(app.getHttpServer()).get('/health/ready').expect(200);
  });

  it('/users/me rejects anonymous callers before loading a profile', async () => {
    await request(app.getHttpServer()).get('/users/me').expect(401);
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it('/users/me returns an active user and loads the profile once', async () => {
    getSession.mockResolvedValue({ user: { id: profile.id }, session: {} });
    await request(app.getHttpServer())
      .get('/users/me')
      .expect(200)
      .expect(profile);
    expect(prisma.user.findUnique).toHaveBeenCalledTimes(1);
  });

  it('/users/me rejects disabled users with an existing session', async () => {
    getSession.mockResolvedValue({ user: { id: profile.id }, session: {} });
    prisma.user.findUnique.mockResolvedValue({ ...profile, active: false });
    await request(app.getHttpServer()).get('/users/me').expect(403);
  });

  it('role restrictions use the current database role', async () => {
    getSession.mockResolvedValue({
      user: { id: profile.id, role: ROLES.ADMIN },
      session: {},
    });
    await request(app.getHttpServer()).get('/testing/roles').expect(403);
    prisma.user.findUnique.mockResolvedValue({ ...profile, role: ROLES.ADMIN });
    await request(app.getHttpServer()).get('/testing/roles').expect(200);
  });

  it('conflicting public and role metadata returns 403 at either level', async () => {
    for (const session of [null, { user: { id: profile.id }, session: {} }]) {
      getSession.mockResolvedValue(session);
      await request(app.getHttpServer())
        .get('/testing/roles/conflict')
        .expect(403);
      await request(app.getHttpServer())
        .get('/testing/public-policy')
        .expect(403);
    }
  });

  afterEach(async () => {
    getSession?.mockRestore();
    await app.close();
  });
});
