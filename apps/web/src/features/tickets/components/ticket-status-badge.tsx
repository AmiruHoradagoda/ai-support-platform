import { Badge } from "@/components/ui/badge";
import type { TicketStatus } from "../types";

const variants = {
  OPEN: "info",
  IN_PROGRESS: "warning",
  WAITING_FOR_CUSTOMER: "warning",
  RESOLVED: "success",
  CLOSED: "default",
} as const;

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  return <Badge variant={variants[status]}>{status.replace(/_/g, " ")}</Badge>;
}
