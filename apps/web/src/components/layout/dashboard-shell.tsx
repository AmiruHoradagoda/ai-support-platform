"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";

import MenuOutlinedIcon from "@mui/icons-material/MenuOutlined";

import type { Role } from "@/features/auth/types";
import { useUiStore } from "@/providers/ui-store-provider";

import { Sidebar } from "./sidebar";
import { SidebarToggle } from "./sidebar-toggle";
import { AccountActions } from "./account-actions";
import { WORKSPACE_TITLES } from "./navigation";

type DashboardShellProps = {
  children: ReactNode;
  role: Role;
};

export function DashboardShell({ children, role }: DashboardShellProps) {
  const collapsed = useUiStore((state) => state.sidebarCollapsed);

  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 48rem)");

    function handleChange(event: MediaQueryListEvent) {
      if (event.matches) {
        setMobileOpen(false);
      }
    }

    media.addEventListener("change", handleChange);

    return () => {
      media.removeEventListener("change", handleChange);
    };
  }, []);

  return (
    <div className="flex min-h-screen">
      {/* Desktop Sidebar */}
      <aside
        id="desktop-workspace-sidebar"
        className={`sticky top-0 hidden h-dvh shrink-0
          self-start overflow-y-auto border-r border-border
          bg-surface p-3 transition-[width] duration-200
          md:block
          ${collapsed ? "w-18" : "w-60"}`}
      >
        <Sidebar role={role} collapsed={collapsed} />
      </aside>

      {/* Mobile Sidebar */}
      <Drawer
        anchor="left"
        variant="temporary"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        slotProps={{
          paper: {
            id: "mobile-workspace-sidebar",
            sx: {
              width: 264,
              maxWidth: "90vw",
              p: 2,
            },
          },
        }}
      >
        <Sidebar role={role} onNavigate={() => setMobileOpen(false)} />
      </Drawer>

      {/* Main Workspace */}
      <div className="min-w-0 flex-1">
        {/* Header */}
        <AppBar
          position="sticky"
          color="inherit"
          elevation={0}
          sx={{
            bgcolor: "background.paper",
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          <Toolbar disableGutters className="gap-2 px-3 sm:px-6">
            {/* Mobile Menu Button */}
            <div className="md:hidden">
              <IconButton
                aria-label="Open navigation"
                aria-expanded={mobileOpen}
                aria-controls={
                  mobileOpen ? "mobile-workspace-sidebar" : undefined
                }
                onClick={() => setMobileOpen(true)}
              >
                <MenuOutlinedIcon />
              </IconButton>
            </div>

            {/* Desktop Sidebar Toggle */}
            <div className="hidden md:block">
              <SidebarToggle />
            </div>

            <Typography
              component="div"
              sx={{ fontWeight: 600 }}
              className="min-w-0 flex-1 truncate"
            >
              {WORKSPACE_TITLES[role]}
            </Typography>

            <AccountActions />
          </Toolbar>
        </AppBar>

        {/* Page Content */}
        <main className="p-3 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
