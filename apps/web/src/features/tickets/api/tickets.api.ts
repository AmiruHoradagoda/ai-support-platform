import { apiFetch } from "@/lib/api/client";

import type {
  CreateTicketInput,
  TicketSummary,
  TicketDetails,
  TicketListParams,
  PaginatedResponse,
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
