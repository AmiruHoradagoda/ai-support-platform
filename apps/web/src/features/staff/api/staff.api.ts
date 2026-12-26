import { apiFetch } from "@/lib/api/client";

import type { PaginatedResponse } from "@/features/tickets/types";

import type {
  Agent,
  AgentListParams,
  CreateAgentInput,
  DisableAgentResult,
} from "../types";

export function listAgents(params: AgentListParams, signal?: AbortSignal) {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });

  if (params.search) {
    query.set("search", params.search);
  }

  if (params.active !== undefined) {
    query.set("active", String(params.active));
  }

  return apiFetch<PaginatedResponse<Agent>>(
    `/users/agents?${query.toString()}`,
    { signal },
  );
}

export function createAgent(input: CreateAgentInput) {
  return apiFetch<Agent>("/users/agents", {
    method: "POST",
    body: input,
  });
}

export function disableAgent(agentId: string) {
  return apiFetch<DisableAgentResult>(
    `/users/agents/${encodeURIComponent(agentId)}/disable`,
    {
      method: "PATCH",
    },
  );
}
