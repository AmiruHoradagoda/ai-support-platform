import type { TicketMessage } from "../types";

type Props = {
  message: TicketMessage;
  isOwnMessage: boolean;
};

export function MessageBubble({ message, isOwnMessage }: Props) {
  return (
    <div className={`flex ${isOwnMessage ? "justify-end" : "justify-start"}`}>
      <div
        className={`min-w-0 max-w-[85%] rounded-lg p-3 ${
          isOwnMessage ? "bg-primary/10" : "bg-background"
        }`}
      >
        <p className="text-xs font-medium text-muted">
          {isOwnMessage ? "You" : message.author.name}
        </p>

        <p className="mt-1 whitespace-pre-wrap wrap-break-word text-sm">
          {message.body}
        </p>

        <p className="mt-2 text-xs text-muted">
          {new Date(message.createdAt).toLocaleString()}
        </p>
      </div>
    </div>
  );
}
