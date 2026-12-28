import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { HealthModule } from '../../../src/health/health.module';
import { PrismaService } from '../../../src/prisma/prisma.service';

jest.mock('../../../src/prisma/prisma.service', () => ({
  PrismaService: class PrismaService {},
}));

describe('HealthController', () => {
  let app: INestApplication<App>;
  const prisma = { $queryRaw: jest.fn() };

  beforeEach(async () => {
    prisma.$queryRaw.mockReset();
    const module: TestingModule = await Test.createTestingModule({
      imports: [HealthModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();

    app = module.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('preserves GET /health without querying the database', async () => {
    prisma.$queryRaw.mockRejectedValue(new Error('Connection refused'));

    await request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({ status: 'ok', service: 'api' });
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });

  it('returns 200 when the database is available', async () => {
    prisma.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);

    await request(app.getHttpServer())
      .get('/health/ready')
      .expect(200)
      .expect({ status: 'ok', database: 'connected' });
  });

  it('returns 503 when the database is unavailable', async () => {
    prisma.$queryRaw.mockRejectedValue(new Error('Connection refused'));

    await request(app.getHttpServer())
      .get('/health/ready')
      .expect(503)
      .expect({ status: 'error', database: 'unavailable' });
  });
});
