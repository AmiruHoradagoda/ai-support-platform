export interface MessageCreatedEvent {
  id: string;
  ticketId: string;
  authorId: string;
  body: string;
  createdAt: Date;

  author: {
    id: string;
    name: string;
  };
}
