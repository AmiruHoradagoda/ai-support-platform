import { Test, TestingModule } from '@nestjs/testing';
import { HealthService } from './health.service';
import { ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

jest.mock('../prisma/prisma.service', () => ({
  PrismaService: class PrismaService {},
}));

describe('HealthService', () => {
  let service: HealthService;
  const prisma = { $queryRaw: jest.fn() };

  beforeEach(async () => {
    prisma.$queryRaw.mockReset();
    const module: TestingModule = await Test.createTestingModule({
      providers: [HealthService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<HealthService>(HealthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('checks database connectivity with SELECT 1', async () => {
    prisma.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);

    await expect(service.getHealthReady()).resolves.toEqual({
      status: 'ok',
      database: 'connected',
    });
    expect(prisma.$queryRaw).toHaveBeenCalledWith(['SELECT 1']);
  });

  it('throws ServiceUnavailableException when the query fails', async () => {
    prisma.$queryRaw.mockRejectedValue(new Error('Connection refused'));

    await expect(service.getHealthReady()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
