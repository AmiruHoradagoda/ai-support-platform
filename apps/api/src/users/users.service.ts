import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getActiveProfile(id: string) {
    // Read current account state, rather than trusting an older session snapshot.
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, role: true, active: true },
    });
    if (!user?.active) throw new ForbiddenException('Account is unavailable');
    return user;
  }
}
