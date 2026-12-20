import type { ReactNode } from "react";

import { RoleGuard } from "@/features/auth/components/role-guard";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function AgentLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard allowedRoles={["AGENT"]}>
      <DashboardShell role="AGENT">{children}</DashboardShell>
    </RoleGuard>
  );
}
