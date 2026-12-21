import type { ReactNode } from "react";

import { RoleGuard } from "@/features/auth/components/role-guard";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { RealtimeProvider } from "@/providers/realtime-provider";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard allowedRoles={["ADMIN"]}>
      <RealtimeProvider>
        <DashboardShell role="ADMIN">{children}</DashboardShell>
      </RealtimeProvider>
    </RoleGuard>
  );
}
