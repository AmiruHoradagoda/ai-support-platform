export type AiJobType = "TRIAGE" | "REPLY_DRAFT";

export type AiJobStatus = "QUEUED" | "RUNNING" | "SUCCEEDED" | "FAILED";

export type AiReviewStatus = "PENDING" | "ACCEPTED" | "EDITED" | "REJECTED";

// =====  AI Job Types =====
export type AiJobListItem = {
  id: string;
  type: AiJobType;
  status: AiJobStatus;

  execution: number;
  attempts: number;
  errorCode: string | null;

  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
};

export type AiJobDetails = AiJobListItem & {
  ticketId: string;
  updatedAt: string;

  suggestion: {
    id: string;
    reviewStatus: AiReviewStatus;
  } | null;
};

// ==== AI Suggestion Type ====
export type AiSuggestion = {
  id: string;
  jobId: string;

  structuredResult: unknown;
  reviewedResult: unknown;

  reviewStatus: AiReviewStatus;
  reviewedAt: string | null;
  createdAt: string;

  job: {
    type: AiJobType;
    execution: number;
  };

  sentMessage: {
    id: string;
    createdAt: string;
  } | null;
};

// ===== Pagination Types ====
export type AiListParams = {
  page?: number;
  limit?: number;
};

export type AiSuggestionListParams = AiListParams & {
  type?: AiJobType;
};

export type AiPage<T> = {
  data: T[];

  meta: {
    page: number;
    limit: number;
    hasMore: boolean;
  };
};

// ==== Mutation Response Types ===
export type AiDraftRequestResult = Pick<
  AiJobDetails,
  "id" | "ticketId" | "type" | "status" | "createdAt"
>;

export type AiJobRetryResult = Pick<
  AiJobDetails,
  "id" | "ticketId" | "type" | "status" | "execution" | "attempts"
>;

export type AiReviewResult = {
  id: string;
  reviewStatus: Exclude<AiReviewStatus, "PENDING">;
  reviewedResult?: unknown;
  ticketId?: string;
};
