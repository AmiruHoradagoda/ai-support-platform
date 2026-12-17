import { Injectable } from '@nestjs/common';

import type { Prisma } from '../generated/prisma/client';
import type { RecordActivityInput } from './types/record-activity-input';

@Injectable()
export class ActivityService {
  async record(tx: Prisma.TransactionClient, input: RecordActivityInput) {
    return tx.activityLog.create({
      data: {
        ticketId: input.ticketId,
        actorId: input.actorId,
        action: input.action,
        metadata: input.metadata ?? {},
      },
    });
  }
}
