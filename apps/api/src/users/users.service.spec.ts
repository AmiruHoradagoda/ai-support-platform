import { ForbiddenException } from '@nestjs/common';
import { UsersService } from './users.service';
import { PrismaService } from '../prisma/prisma.service';

describe('UsersService', () => {
  const findUnique = jest.fn();
  const service = new UsersService({
    user: { findUnique },
  } as unknown as PrismaService);
  beforeEach(() => jest.resetAllMocks());

  it('selects only the safe projection from the current database row', async () => {
    const profile = {
      id: 'user-id',
      name: 'Customer',
      email: 'customer@example.com',
      role: 'CUSTOMER',
      active: true,
    };
    findUnique.mockResolvedValue(profile);
    await expect(service.getActiveProfile(profile.id)).resolves.toEqual(
      profile,
    );
    expect(findUnique).toHaveBeenCalledWith({
      where: { id: profile.id },
      select: { id: true, name: true, email: true, role: true, active: true },
    });
  });

  it.each([
    null,
    { active: false },
    { active: true, role: 'OWNER' },
    { active: true, role: 'ADMIN,CUSTOMER' },
    { active: true, role: null },
  ])('rejects unavailable accounts: %p', async (user) => {
    findUnique.mockResolvedValue(user);
    await expect(service.getActiveProfile('user-id')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('propagates database failures without granting access', async () => {
    const failure = new Error('Database unavailable');
    findUnique.mockRejectedValue(failure);
    await expect(service.getActiveProfile('user-id')).rejects.toBe(failure);
  });
});
