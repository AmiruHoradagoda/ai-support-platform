import type { Prisma } from '../../generated/prisma/client';
import type { ActivityAction } from '../../generated/prisma/enums';

export interface RecordActivityInput {
  ticketId: string;
  actorId: string | null;
  action: ActivityAction;
  metadata?: Prisma.InputJsonObject;
}
