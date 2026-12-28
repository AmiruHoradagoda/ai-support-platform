import type { TicketActivity } from "../types";

const activityLabels: Record<string, string> = {
  TICKET_CREATED: "Ticket created",
  TICKET_CLAIMED: "Ticket claimed",
  TICKET_ASSIGNED: "Ticket assigned",
  TICKET_REASSIGNED: "Ticket reassigned",
  TICKET_STATUS_CHANGED: "Status changed",
  TICKET_CLASSIFICATION_CHANGED: "Classification changed",
  MESSAGE_SENT: "Message sent",
  AI_SUGGESTION_REVIEWED: "AI suggestion reviewed",
};

function formatValue(value: string): string {
  const formatted = value.toLowerCase().replace(/_/g, " ");

  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatActivityAction(action: string): string {
  return activityLabels[action] ?? formatValue(action);
}

function describeChange(
  label: string,
  previous: unknown,
  next: unknown,
): string | null {
  if (
    typeof previous !== "string" ||
    typeof next !== "string" ||
    previous === next
  ) {
    return null;
  }

  return `${label}: ${formatValue(previous)} → ${formatValue(next)}`;
}

export function getActivityDetails(activity: TicketActivity): string[] {
  const metadata = activity.metadata;

  if (
    typeof metadata !== "object" ||
    metadata === null ||
    Array.isArray(metadata)
  ) {
    return [];
  }

  const values = metadata as Record<string, unknown>;

  const details: Array<string | null> = [];

  switch (activity.action) {
    case "TICKET_STATUS_CHANGED":
      details.push(
        describeChange("Status", values.previousStatus, values.newStatus),
      );

      break;

    case "TICKET_CLASSIFICATION_CHANGED":
    case "AI_SUGGESTION_REVIEWED":
      if (typeof values.reviewStatus === "string") {
        details.push(`Review: ${formatValue(values.reviewStatus)}`);
      }

      details.push(
        describeChange("Priority", values.previousPriority, values.newPriority),
        describeChange("Category", values.previousCategory, values.newCategory),
      );

      break;

    case "MESSAGE_SENT":
      if (typeof values.aiSuggestionId === "string") {
        details.push("AI-assisted reply");
      }

      break;
  }

  return details.filter((detail): detail is string => detail !== null);
}
