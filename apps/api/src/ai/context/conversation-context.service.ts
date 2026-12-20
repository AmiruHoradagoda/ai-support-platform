import type { PrismaService } from '../../prisma/prisma.service';
import type { ConversationContext } from './conversation-context';

import { AiGenerationError } from '../../ai-jobs/ai-generation.error';
import { sanitizeAiText } from '../security/ai-text-sanitizer';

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

    const subject = sanitizeAiText(ticket.subject, 200);

    const description = sanitizeAiText(ticket.description, 3000);

    let contentTruncated = subject.truncated || description.truncated;

    const messages: ConversationContext['messages'] = [];

    for (const message of recentMessages) {
      const content = sanitizeAiText(message.body, MESSAGE_LENGTH);

      if (content.truncated) {
        contentTruncated = true;
      }

      messages.push({
        speaker:
          message.authorId === ticket.customerId ? 'CUSTOMER' : 'SUPPORT_STAFF',

        text: content.text,
      });
    }

    return {
      ticket: {
        subject: subject.text,
        description: description.text,
      },

      messages,
      hasEarlierMessages: ticket.messages.length > MESSAGE_LIMIT,

      contentTruncated,
    };
  }
}
