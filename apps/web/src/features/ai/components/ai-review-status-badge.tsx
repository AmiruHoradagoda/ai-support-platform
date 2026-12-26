import { Badge } from "@/components/ui/badge";
import type { AiReviewStatus } from "../types";

const variants = {
  PENDING: "warning",
  ACCEPTED: "success",
  EDITED: "info",
  REJECTED: "danger",
} as const;

export function AiReviewStatusBadge({ status }: { status: AiReviewStatus }) {
  return <Badge variant={variants[status]}>{status}</Badge>;
}
