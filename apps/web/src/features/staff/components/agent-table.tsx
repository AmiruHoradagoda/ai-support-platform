import { Badge } from "@/components/ui/badge";
import type { Agent } from "../types";
import { DisableAgentAction } from "./disable-agent-action";

type Props = {
  agents: Agent[];
  userId: string;
};

export function AgentTable({ agents, userId }: Props) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-surface">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-border bg-background">
          <tr>
            <th className="p-4">Name</th>
            <th className="p-4">Email</th>
            <th className="p-4">Status</th>
            <th className="p-4">Created At</th>
            <th className="p-4">Actions</th>
          </tr>
        </thead>

        <tbody>
          {agents.map((agent) => (
            <tr key={agent.id} className="border-b border-border last:border-0">
              <td className="p-4 font-medium">{agent.name}</td>

              <td className="p-4">{agent.email}</td>

              <td className="p-4">
                <Badge variant={agent.active ? "success" : "default"}>
                  {agent.active ? "Active" : "Disabled"}
                </Badge>
              </td>

              <td className="p-4">
                {new Date(agent.createdAt).toLocaleDateString()}
              </td>
              <td className="p-4">
                {agent.active && (
                  <DisableAgentAction userId={userId} agentId={agent.id} />
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
