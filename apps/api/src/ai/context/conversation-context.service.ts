import type { PrismaService } from '../../prisma/prisma.service';
import type { ConversationContext } from './conversation-context';

import { AiGenerationError } from '../../ai-jobs/ai-generation.error';

const MESSAGE_LIMIT = 10;
const MESSAGE_LENGTH = 800;

export class ConversationContextService {
  constructor(private readonly prisma: PrismaService) {}

  async build(ticketId: string): Promise<ConversationContext> {
    const ticket = await this.prisma.ticket.findUnique({
      where: {
        id: ticketId,
      },
      select: {
        customerId: true,
        subject: true,
        description: true,

        messages: {
          take: MESSAGE_LIMIT + 1,

          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],

          select: {
            authorId: true,
            body: true,
          },
        },
      },
    });

    if (!ticket) {
      throw new AiGenerationError('AI_PROCESSING_FAILED', false);
    }

    const recentMessages = ticket.messages.slice(0, MESSAGE_LIMIT).reverse();

    return {
      ticket: {
        subject: ticket.subject.slice(0, 200),
        description: ticket.description.slice(0, 3000),
      },

      messages: recentMessages.map((message) => ({
        speaker:
          message.authorId === ticket.customerId ? 'CUSTOMER' : 'SUPPORT_STAFF',

        text: message.body.slice(0, MESSAGE_LENGTH),
      })),

      hasEarlierMessages: ticket.messages.length > MESSAGE_LIMIT,

      contentTruncated:
        ticket.subject.length > 200 ||
        ticket.description.length > 3000 ||
        recentMessages.some((message) => message.body.length > MESSAGE_LENGTH),
    };
  }
}
