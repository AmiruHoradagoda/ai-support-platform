"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { getRoleHome } from "@/features/auth/utils/role-home";
import { Button } from "@/components/ui/button";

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
        <p>Unable to verify your session.</p>

        <Button onClick={() => refetch()}>Try again</Button>
      </main>
    );
  }

  return <main className="p-6">Checking session...</main>;
}
