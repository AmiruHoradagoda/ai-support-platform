import { Badge } from "@/components/ui/badge";
import type { TicketPriority } from "../types";

const variants = {
  LOW: "default",
  NORMAL: "info",
  HIGH: "warning",
  URGENT: "danger",
} as const;

export function TicketPriorityBadge({ priority }: { priority: TicketPriority }) {
  return <Badge variant={variants[priority]}>{priority}</Badge>;
}
