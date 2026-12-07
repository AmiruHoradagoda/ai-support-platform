import { ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma, Role } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let service: UsersService;
  let createUser: jest.Mock<Promise<unknown>, [Prisma.UserCreateArgs]>;

  beforeEach(async () => {
    createUser = jest.fn<Promise<unknown>, [Prisma.UserCreateArgs]>();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: PrismaService,
          useValue: { user: { create: createUser } },
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createCustomer', () => {
    const email = 'customer@example.com';
    const passwordHash = 'hashed-password';

    it('calls Prisma with the correct data for a valid customer', async () => {
      const customer = {
        id: 'customer-id',
        email,
        role: Role.CUSTOMER,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
      };
      createUser.mockResolvedValue(customer);

      const result = await service.createCustomer(email, passwordHash);

      expect(createUser).toHaveBeenCalledTimes(1);
      expect(createUser).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { email, passwordHash, role: Role.CUSTOMER },
        }),
      );
      expect(result).toEqual(customer);
    });

    it('always uses the CUSTOMER role', async () => {
      await service.createCustomer(email, passwordHash);

      const [args] = createUser.mock.calls[0];
      expect(args.data.role).toBe(Role.CUSTOMER);
    });

    it('selects public customer fields without requesting passwordHash', async () => {
      await service.createCustomer(email, passwordHash);

      const [args] = createUser.mock.calls[0];
      expect(args.select).toEqual({
        id: true,
        email: true,
        role: true,
        createdAt: true,
      });
      expect(args.select).not.toHaveProperty('passwordHash');
    });

    it('converts a duplicate email P2002 error into ConflictException', async () => {
      const error = new Prisma.PrismaClientKnownRequestError(
        'Unique constraint failed on email',
        {
          code: 'P2002',
          clientVersion: '7.10.1',
          meta: { target: ['email'] },
        },
      );
      createUser.mockRejectedValue(error);

      const result = service.createCustomer(email, passwordHash);

      await expect(result).rejects.toBeInstanceOf(ConflictException);
      await expect(result).rejects.toThrow('Email is already registered');
    });

    it('propagates the original unexpected database error', async () => {
      const error = new Error('Database connection failed');
      createUser.mockRejectedValue(error);

      await expect(service.createCustomer(email, passwordHash)).rejects.toBe(
        error,
      );
    });
  });
});
