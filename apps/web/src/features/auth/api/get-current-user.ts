import { apiFetch } from "@/lib/api/client";
import type { AuthenticatedUser } from "../types";

export const CURRENT_USER_QUERY_KEY = ["current-user"] as const;

export function getCurrentUser(signal?: AbortSignal) {
  return apiFetch<AuthenticatedUser>("/users/me", {
    signal,
  });
}
