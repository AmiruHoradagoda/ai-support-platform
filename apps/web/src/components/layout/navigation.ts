import type { Role } from "@/features/auth/types";

type NavItem = {
  label: string;
  shortLabel: string;
  href: string;
};

export const NAVIGATION: Record<Role, NavItem[]> = {
  CUSTOMER: [
    {
      label: "My Tickets",
      shortLabel: "Tickets",
      href: "/customer",
    },
  ],

  AGENT: [
    {
      label: "Ticket Queue",
      shortLabel: "Queue",
      href: "/agent",
    },
  ],

  ADMIN: [
    {
      label: "Support Agents",
      shortLabel: "Agents",
      href: "/admin",
    },
    {
      label: "All Tickets",
      shortLabel: "Tickets",
      href: "/admin/tickets",
    },
  ],
};

export const WORKSPACE_TITLES: Record<Role, string> = {
  CUSTOMER: "Customer Portal",
  AGENT: "Agent Workspace",
  ADMIN: "Admin Panel",
};
