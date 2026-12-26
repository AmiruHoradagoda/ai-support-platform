import { apiFetch } from "@/lib/api/client";

import type {
  CreateTicketInput,
  TicketSummary,
  TicketDetails,
  TicketListParams,
  PaginatedResponse,
  TicketQueueParams,
  TicketQueueItem,
  ClaimTicketResult,
  TicketStatus,
  UpdateTicketClassificationInput,
  TicketActivity,
} from "../types";

export function createTicket(input: CreateTicketInput) {
  return apiFetch<TicketDetails>("/tickets", {
    method: "POST",
    body: input,
  });
}

export function listMyTickets(params: TicketListParams, signal?: AbortSignal) {
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  }

  return apiFetch<PaginatedResponse<TicketSummary>>(
    `/tickets?${query.toString()}`,
    { signal },
  );
}

export function getTicketDetails(ticketId: string, signal?: AbortSignal) {
  return apiFetch<TicketDetails>(`/tickets/${encodeURIComponent(ticketId)}`, {
    signal,
  });
}

export function listTicketQueue(
  params: TicketQueueParams,
  signal?: AbortSignal,
) {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  });

  return apiFetch<PaginatedResponse<TicketQueueItem>>(
    `/tickets/queue?${query.toString()}`,
    { signal },
  );
}

export function claimTicket(ticketId: string) {
  return apiFetch<ClaimTicketResult>(
    `/tickets/${encodeURIComponent(ticketId)}/claim`,
    {
      method: "POST",
    },
  );
}

export function updateTicketStatus(ticketId: string, status: TicketStatus) {
  return apiFetch<{
    id: string;
    status: TicketStatus;
    updatedAt: string;
  }>(`/tickets/${encodeURIComponent(ticketId)}/status`, {
    method: "PATCH",
    body: { status },
  });
}
export function updateTicketClassification(
  ticketId: string,
  input: UpdateTicketClassificationInput,
) {
  return apiFetch<Pick<TicketSummary, "id" | "priority" | "category">>(
    `/tickets/${encodeURIComponent(ticketId)}/classification`,
    {
      method: "PATCH",
      body: input,
    },
  );
}

export function listTicketActivities(
  ticketId: string,
  page: number,
  limit: number,
  signal?: AbortSignal,
) {
  return apiFetch<PaginatedResponse<TicketActivity>>(
    `/tickets/${encodeURIComponent(ticketId)}/activity?page=${page}&limit=${limit}`,
    { signal },
  );
}

export function assignTicket(ticketId: string, agentId: string) {
  return apiFetch<{
    id: string;
    assignedAgentId: string;
  }>(`/tickets/${encodeURIComponent(ticketId)}/assign`, {
    method: "PATCH",
    body: { agentId },
  });
}
