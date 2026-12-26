"use client";

import { LoadingState, ErrorState, EmptyState } from "@/components/ui/feedback";

import { useState } from "react";

import { Button } from "@/components/ui/button";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";

import { useAgents } from "@/features/staff/hooks/use-agents";
import { AgentTable } from "@/features/staff/components/agent-table";
import { AgentFilters } from "@/features/staff/components/agent-filters";

import type { AgentListParams } from "@/features/staff/types";
import { CreateAgentForm } from "@/features/staff/components/create-agent-form";

export default function AdminPage() {
  const { data: user } = useCurrentUser();

  const userId = user?.role === "ADMIN" ? user.id : undefined;

  const [params, setParams] = useState<AgentListParams>({
    page: 1,
    limit: 10,
  });

  const query = useAgents(userId, params);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Support Agents</h1>

      <AgentFilters params={params} onApply={setParams} />
      {userId && <CreateAgentForm userId={userId} />}
      {query.data && query.isError && (
        <ErrorState
          message={query.error.message}
          onRetry={() => void query.refetch()}
        />
      )}
      {query.isPending ? (
        <LoadingState message="Loading agents..." />
      ) : query.isError && !query.data ? (
        <ErrorState
          message={query.error.message}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <>
          <p className="text-sm text-muted">
            Total agents: {query.data.meta.total}
          </p>

          {query.data.data.length === 0 ? (
            <EmptyState
              title="No agents found"
              description="Try adjusting your search or filters."
            />
          ) : (
            userId && <AgentTable agents={query.data.data} userId={userId} />
          )}

          <div className="flex items-center justify-between">
            <Button
              variant="secondary"
              disabled={params.page <= 1}
              onClick={() =>
                setParams((previous) => ({
                  ...previous,
                  page: previous.page - 1,
                }))
              }
            >
              Previous
            </Button>

            <p className="text-sm text-muted">
              Page {params.page} of {Math.max(1, query.data.meta.totalPages)}
            </p>

            <Button
              variant="secondary"
              disabled={params.page >= query.data.meta.totalPages}
              onClick={() =>
                setParams((previous) => ({
                  ...previous,
                  page: previous.page + 1,
                }))
              }
            >
              Next
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
