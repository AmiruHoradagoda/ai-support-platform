export interface ConversationContext {
  ticket: {
    subject: string;
    description: string;
  };

  messages: {
    speaker: 'CUSTOMER' | 'SUPPORT_STAFF';
    text: string;
  }[];

  hasEarlierMessages: boolean;
  contentTruncated: boolean;
}
