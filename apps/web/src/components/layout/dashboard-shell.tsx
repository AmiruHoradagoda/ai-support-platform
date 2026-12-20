"use client";

import type { ReactNode } from "react";

import Link from "next/link";
import { usePathname } from "next/navigation";

import type { Role } from "@/features/auth/types";
import { useUiStore } from "@/providers/ui-store-provider";

import { SidebarToggle } from "./sidebar-toggle";
import { NAVIGATION, WORKSPACE_TITLES } from "./navigation";
import { AccountActions } from "./account-actions";

type DashboardShellProps = {
  children: ReactNode;
  role: Role;
};

export function DashboardShell({ children, role }: DashboardShellProps) {
  const pathname = usePathname();

  const collapsed = useUiStore((state) => state.sidebarCollapsed);

  const navigation = NAVIGATION[role];

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside
        className={`shrink-0 border-b border-border
          bg-surface p-4 md:border-b-0 md:border-r
          transition-[width] duration-200
          ${collapsed ? "md:w-24" : "md:w-60"}`}
      >
        <div className="mb-6 font-semibold text-primary">
          <span className={collapsed ? "md:hidden" : ""}>AI Support</span>

          {collapsed && <span className="hidden md:inline">AI</span>}
        </div>

        <nav
          aria-label="Workspace navigation"
          className="flex flex-wrap gap-2 md:flex-col"
        >
          {navigation.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "location" : undefined}
                className={`rounded-lg px-3 py-2 text-sm
                  font-medium transition-colors
                  ${
                    active
                      ? "bg-blue-50 text-primary"
                      : "text-muted hover:bg-slate-100"
                  }`}
              >
                <span className={collapsed ? "md:hidden" : ""}>
                  {item.label}
                </span>

                {collapsed && (
                  <span className="hidden md:inline">{item.shortLabel}</span>
                )}
              </Link>
            );
          })}
        </nav>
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
