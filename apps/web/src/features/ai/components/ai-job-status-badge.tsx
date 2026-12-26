import { Badge } from "@/components/ui/badge";
import type { AiJobStatus } from "../types";

const variants = {
  QUEUED: "default",
  RUNNING: "info",
  SUCCEEDED: "success",
  FAILED: "danger",
} as const;

export function AiJobStatusBadge({ status }: { status: AiJobStatus }) {
  return <Badge variant={variants[status]}>{status}</Badge>;
}
