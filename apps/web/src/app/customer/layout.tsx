import type { ReactNode } from "react";

import { RoleGuard } from "@/features/auth/components/role-guard";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { RealtimeProvider } from "@/providers/realtime-provider";

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard allowedRoles={["CUSTOMER"]}>
      <RealtimeProvider>
        <DashboardShell role="CUSTOMER">{children}</DashboardShell>
      </RealtimeProvider>
    </RoleGuard>
  );
}
