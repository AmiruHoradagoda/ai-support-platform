import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { randomUUID } from 'node:crypto';

import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '../generated/prisma/client';
import { ROLES } from '../auth/types/role';
import { hashPassword } from '../auth/password';

import type { CreateAgentDto } from './dto/create-agent.dto';
import { ListAgentsDto } from './dto/list-agents.dto';

@Injectable()
export class StaffService {
  constructor(private readonly prisma: PrismaService) {}

  async createAgent(dto: CreateAgentDto) {
    if (dto.password.length < 8 || dto.password.length > 128) {
      throw new BadRequestException('Invalid password length');
    }

    const userId = randomUUID();

    const passwordHash = await hashPassword(dto.password);

    try {
      return await this.prisma.user.create({
        data: {
          id: userId,
          name: dto.name,
          email: dto.email,
          role: ROLES.AGENT,
          active: true,
          emailVerified: false,

          accounts: {
            create: {
              accountId: userId,
              providerId: 'credential',
              password: passwordHash,
            },
          },
        },

        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          active: true,
          createdAt: true,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'An account with these details already exists',
        );
      }

      throw error;
    }
  }

  async listAgents(dto: ListAgentsDto) {
    const { page, limit, search, active } = dto;

    const where: Prisma.UserWhereInput = {
      role: ROLES.AGENT,
    };

    if (active !== undefined) {
      where.active = active;
    }

    if (search) {
      where.OR = [
        {
          name: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          email: {
            contains: search,
            mode: 'insensitive',
          },
        },
      ];
    }

    const [agents, total] = await this.prisma.$transaction(
      [
        this.prisma.user.findMany({
          where,
          skip: (page - 1) * limit,
          take: limit,
          orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            active: true,
            createdAt: true,
          },
        }),

        this.prisma.user.count({ where }),
      ],
      {
        isolationLevel: 'RepeatableRead',
      },
    );

    return {
      data: agents,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
  async disableAgent(agentId: string) {
    return this.prisma.$transaction(async (tx) => {
      const result = await tx.user.updateMany({
        where: {
          id: agentId,
          role: ROLES.AGENT,
        },
        data: {
          active: false,
        },
      });

      if (result.count === 0) {
        throw new NotFoundException('Agent not found');
      }

      await tx.session.deleteMany({
        where: {
          userId: agentId,
        },
      });

      return {
        id: agentId,
        active: false,
      };
    });
  }
}
