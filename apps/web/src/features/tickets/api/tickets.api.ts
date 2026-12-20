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
