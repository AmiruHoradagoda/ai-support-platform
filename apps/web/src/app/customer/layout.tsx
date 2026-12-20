import type { ReactNode } from "react";
import { RoleGuard } from "@/features/auth/components/role-guard";

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return <RoleGuard allowedRoles={["CUSTOMER"]}>{children}</RoleGuard>;
}
