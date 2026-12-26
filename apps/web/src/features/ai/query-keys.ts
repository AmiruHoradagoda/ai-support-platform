import type { AiListParams, AiSuggestionListParams } from "./types";

export const aiKeys = {
  ticket: (userId: string, ticketId: string) =>
    ["ai", userId, ticketId] as const,

  jobs: (userId: string, ticketId: string) =>
    ["ai", userId, ticketId, "jobs"] as const,

  jobList: (userId: string, ticketId: string, params: AiListParams) =>
    ["ai", userId, ticketId, "jobs", params] as const,

  suggestions: (userId: string, ticketId: string) =>
    ["ai", userId, ticketId, "suggestions"] as const,

  suggestionList: (
    userId: string,
    ticketId: string,
    params: AiSuggestionListParams,
  ) => ["ai", userId, ticketId, "suggestions", params] as const,
};
