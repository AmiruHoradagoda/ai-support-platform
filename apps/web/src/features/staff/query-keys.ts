import type { AgentListParams } from "./types";

export const staffKeys = {
  all: (userId: string) => ["staff", userId] as const,

  agents: (userId: string) => ["staff", userId, "agents"] as const,

  agentList: (userId: string, params: AgentListParams) =>
    ["staff", userId, "agents", params] as const,
};
