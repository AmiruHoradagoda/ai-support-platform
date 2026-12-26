"use client";

import { Button } from "@/components/ui/button";
import { useDisableAgent } from "../hooks/use-disable-agent";

type Props = {
  userId: string;
  agentId: string;
};

export function DisableAgentAction({ userId, agentId }: Props) {
  const mutation = useDisableAgent(userId);

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="danger"
        disabled={mutation.isPending}
        onClick={() => {
          if (mutation.isPending) return;

          const confirmed = window.confirm(
            "Disable this agent? Their sessions will be revoked, but tickets will remain assigned.",
          );

          if (confirmed) {
            mutation.mutate(agentId);
          }
        }}
      >
        {mutation.isPending ? "Disabling..." : "Disable"}
      </Button>

      {mutation.isError && (
        <p role="alert" className="text-xs text-danger">
          {mutation.error.message}
        </p>
      )}
    </div>
  );
}
