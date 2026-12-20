"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { authClient } from "@/lib/auth/auth-client";
import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { CURRENT_USER_QUERY_KEY } from "@/features/auth/api/get-current-user";
import { useUiStore } from "@/providers/ui-store-provider";

import { Button } from "@/components/ui/button";

export function AccountActions() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: user, isError } = useCurrentUser();

  const setSidebarCollapsed = useUiStore((state) => state.setSidebarCollapsed);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    setIsLoading(true);
    setError("");

    try {
      const { error } = await authClient.signOut();

      if (error) {
        setError("Unable to sign out. Please try again.");
        return;
      }

      await queryClient.cancelQueries();

      queryClient.clear();

      queryClient.setQueryData(CURRENT_USER_QUERY_KEY, null);

      setSidebarCollapsed(false);

      router.replace("/login");
    } catch {
      setError("Unable to sign out. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-3">
        {!isError && user && (
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium">{user.name}</p>

            <p className="text-xs text-muted">{user.role}</p>
          </div>
        )}

        <Button
          variant="secondary"
          isLoading={isLoading}
          onClick={handleLogout}
        >
          Sign out
        </Button>
      </div>

      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
