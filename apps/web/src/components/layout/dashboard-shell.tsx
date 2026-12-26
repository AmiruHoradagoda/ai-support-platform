"use client";

import type { ReactNode } from "react";
import type { Role } from "@/features/auth/types";
import { useUiStore } from "@/providers/ui-store-provider";
import { SidebarToggle } from "./sidebar-toggle";
import { WORKSPACE_TITLES } from "./navigation";
import { Sidebar } from "./sidebar";
import { AccountActions } from "./account-actions";

type DashboardShellProps = {
  children: ReactNode;
  role: Role;
};

export function DashboardShell({ children, role }: DashboardShellProps) {
  const collapsed = useUiStore((state) => state.sidebarCollapsed);

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside
        className={`shrink-0 border-b border-border
    bg-surface p-3 md:border-b-0 md:border-r
    transition-[width] duration-200
    ${collapsed ? "md:w-18" : "md:w-60"}`}
      >
        <Sidebar role={role} collapsed={collapsed} />
      </aside>
      <div className="min-w-0 flex-1">
        <header
          className="flex min-h-16 items-center gap-4
          border-b border-border bg-surface px-6 py-3"
        >
          <div className="hidden md:block">
            <SidebarToggle />
          </div>

          <h1 className="flex-1 font-semibold">{WORKSPACE_TITLES[role]}</h1>

          <AccountActions />
        </header>

        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
