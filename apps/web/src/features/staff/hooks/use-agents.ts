"use client";

import { useQuery } from "@tanstack/react-query";

import { listAgents } from "../api/staff.api";
import { staffKeys } from "../query-keys";
import type { AgentListParams } from "../types";

export function useAgents(userId: string | undefined, params: AgentListParams) {
  return useQuery({
    queryKey: staffKeys.agentList(userId ?? "anonymous", params),

    queryFn: ({ signal }) => listAgents(params, signal),

    enabled: Boolean(userId),
  });
}
