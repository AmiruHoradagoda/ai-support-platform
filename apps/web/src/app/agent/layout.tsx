import type { ReactNode } from "react";

import { RoleGuard } from "@/features/auth/components/role-guard";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { RealtimeProvider } from "@/providers/realtime-provider";

export default function AgentLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard allowedRoles={["AGENT"]}>
      <RealtimeProvider>
        <DashboardShell role="AGENT">{children}</DashboardShell>
      </RealtimeProvider>
    </RoleGuard>
  );
}
