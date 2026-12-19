import { ForbiddenException, Injectable } from '@nestjs/common';

import type { Prisma } from '../generated/prisma/client';

export interface AiJobActor {
  id: string;
  role: string;
}

@Injectable()
export class AiJobAccessService {
  buildTicketScope(user: AiJobActor): Prisma.TicketWhereInput {
    if (user.role === 'ADMIN') {
      return {};
    }

    if (user.role === 'AGENT') {
      return {
        assignedAgentId: user.id,
      };
    }

    throw new ForbiddenException('Staff access required');
  }

  buildJobScope(user: AiJobActor): Prisma.AiJobWhereInput {
    return {
      ticket: {
        is: this.buildTicketScope(user),
      },
    };
  }
  buildSuggestionScope(user: AiJobActor): Prisma.AiSuggestionWhereInput {
    return {
      job: {
        is: this.buildJobScope(user),
      },
    };
  }
}
