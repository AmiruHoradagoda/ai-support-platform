import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { isRole } from '../auth/types/role';
import type { AuthenticatedUser } from '../auth/types/authenticated-user';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getActiveProfile(id: string): Promise<AuthenticatedUser> {
    // Read current account state, rather than trusting an older session snapshot.
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, role: true, active: true },
    });
    if (!user?.active) {
      throw new ForbiddenException('Account is unavailable');
    }

    if (!isRole(user.role)) {
      throw new ForbiddenException('Invalid account role');
    }
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      active: user.active,
    };
  }
}
