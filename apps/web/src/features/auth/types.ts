export type Role = "CUSTOMER" | "AGENT" | "ADMIN";

export type AuthenticatedUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
};
