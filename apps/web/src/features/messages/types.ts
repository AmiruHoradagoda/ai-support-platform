export type TicketMessage = {
  id: string;
  ticketId: string;
  body: string;
  createdAt: string;

  author: {
    id: string;
    name: string;
  };
};

export type SentMessage = TicketMessage & {
  authorId: string;
};

export type SendMessageInput = {
  body: string;
};

export type MessageListParams = {
  limit?: number;
  cursor?: string | null;
};

export type MessagePage = {
  data: TicketMessage[];

  meta: {
    hasMore: boolean;
    nextCursor: string | null;
  };
};
