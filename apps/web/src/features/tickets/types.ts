export const TICKET_STATUSES = [
  "OPEN",
  "IN_PROGRESS",
  "WAITING_FOR_CUSTOMER",
  "RESOLVED",
  "CLOSED",
] as const;

export const TICKET_PRIORITIES = ["LOW", "NORMAL", "HIGH", "URGENT"] as const;

export const TICKET_CATEGORIES = [
  "UNCATEGORIZED",
  "BUG",
  "ACCOUNT",
  "BILLING",
  "FEATURE_REQUEST",
  "GENERAL",
] as const;

export type TicketStatus = (typeof TICKET_STATUSES)[number];

export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

export type TicketCategory = (typeof TICKET_CATEGORIES)[number];

export type TicketSummary = {
  id: string;
  subject: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: TicketCategory;
  createdAt: string;
  updatedAt: string;
};

export type TicketDetails = TicketSummary & {
  customerId: string;
  assignedAgentId: string | null;
  description: string;
};

export type CreateTicketInput = {
  subject: string;
  description: string;
};

export type TicketListParams = {
  page: number;
  limit: number;

  status?: TicketStatus;
  priority?: TicketPriority;
  category?: TicketCategory;
  search?: string;

  sortBy?: "createdAt" | "updatedAt" | "priority";
  sortOrder?: "asc" | "desc";
};

export type PaginatedResponse<T> = {
  data: T[];

  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type TicketQueueParams = TicketListParams & {
  assignment?: "assigned" | "unassigned";
};

export type TicketQueueItem = TicketSummary & {
  customer: {
    id: string;
    name: string;
  };

  assignedAgent: {
    id: string;
    name: string;
    active: boolean;
  } | null;
};

export type ClaimTicketResult = {
  id: string;
  assignedAgentId: string;
};

export type UpdateTicketClassificationInput = {
  priority?: TicketPriority;
  category?: TicketCategory;
};

export type TicketActivity = {
  id: string;
  action: string;
  metadata: unknown;
  createdAt: string;

  actor: {
    id: string;
    name: string;
  } | null;
};
