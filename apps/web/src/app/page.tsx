"use client";

import { LoadingState, ErrorState } from "@/components/ui/feedback";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { getRoleHome } from "@/features/auth/utils/role-home";

export default function HomePage() {
  const router = useRouter();

  const {
    data: user,
    isPending,
    isFetchedAfterMount,
    isError,
    refetch,
  } = useCurrentUser();

  useEffect(() => {
    if (isPending || !isFetchedAfterMount || isError) {
      return;
    }

    router.replace(user?.active ? getRoleHome(user.role) : "/login");
  }, [user, isPending, isFetchedAfterMount, isError, router]);

  if (isError) {
    return (
      <main className="space-y-4 p-6">
        <ErrorState
          message="Unable to verify your session."
          onRetry={() => void refetch()}
        />
      </main>
    );
  }

  return (
    <main className="p-6">
      <LoadingState message="Checking session..." />
    </main>
  );
}
