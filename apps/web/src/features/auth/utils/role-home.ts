import type { Role } from "../types";

const ROLE_HOME: Record<Role, string> = {
  CUSTOMER: "/customer",
  AGENT: "/agent",
  ADMIN: "/admin",
};

export function getRoleHome(role: Role): string {
  return ROLE_HOME[role];
}
