import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma, Role } from '../generated/prisma/client';

import { PrismaService } from '../prisma/prisma.service';
@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}
  async createCustomer(email: string, passwordHash: string) {
    try {
      return await this.prisma.user.create({
        data: {
          email,
          passwordHash,
          role: Role.CUSTOMER,
        },
        select: {
          id: true,
          email: true,
          role: true,
          createdAt: true,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Email is already registered');
      }

      throw error;
    }
  }
}
