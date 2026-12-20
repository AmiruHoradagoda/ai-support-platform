import { apiFetch } from "@/lib/api/client";
import type { AuthenticatedUser } from "../types";

export function getCurrentUser(signal?: AbortSignal) {
  return apiFetch<AuthenticatedUser>("/users/me", {
    signal,
  });
}
