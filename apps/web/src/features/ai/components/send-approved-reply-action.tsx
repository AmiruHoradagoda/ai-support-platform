"use client";

import { Button } from "@/components/ui/button";

import { useSendApprovedReply } from "../hooks/use-send-approved-reply";

type Props = {
  userId: string;
  ticketId: string;
  suggestionId: string;
};

export function SendApprovedReplyAction({
  userId,
  ticketId,
  suggestionId,
}: Props) {
  const mutation = useSendApprovedReply(userId, ticketId);

  return (
    <div className="space-y-2">
      <Button
        type="button"
        disabled={mutation.isPending}
        onClick={() => mutation.mutate(suggestionId)}
      >
        {mutation.isPending ? "Sending..." : "Send Approved Reply"}
      </Button>

      {mutation.isError && (
        <p role="alert" className="text-sm text-danger">
          {mutation.error.message}
        </p>
      )}
    </div>
  );
}
