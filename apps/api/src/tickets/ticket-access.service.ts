import { Injectable, ForbiddenException } from '@nestjs/common';

import type { Prisma } from '../generated/prisma/client';
import { ROLES } from '../auth/types/role';
import type { AuthenticatedUser } from '../auth/types/authenticated-user';

@Injectable()
export class TicketAccessService {
  buildReadScope(user: AuthenticatedUser): Prisma.TicketWhereInput {
    switch (user.role) {
      case ROLES.CUSTOMER:
        return {
          customerId: user.id,
        };

      case ROLES.AGENT:
      case ROLES.ADMIN:
        return {};

      default:
        throw new ForbiddenException('Insufficient permissions');
    }
  }

  buildManagementScope(user: AuthenticatedUser): Prisma.TicketWhereInput {
    switch (user.role) {
      case ROLES.AGENT:
        return {
          assignedAgentId: user.id,
        };

      case ROLES.ADMIN:
        return {};

      default:
        throw new ForbiddenException('Insufficient permissions');
    }
  }

  buildConversationScope(user: AuthenticatedUser): Prisma.TicketWhereInput {
    if (user.role === ROLES.CUSTOMER) {
      return {
        customerId: user.id,
      };
    }

    return this.buildManagementScope(user);
  }
}
