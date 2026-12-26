"use client";

import { LoadingState, ErrorState } from "@/components/ui/feedback";

import { Fragment, useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import { useCurrentUser } from "../hooks/use-current-user";
import { getRoleHome } from "../utils/role-home";
import type { Role } from "../types";

type RoleGuardProps = {
  children: ReactNode;
  allowedRoles: Role[];
};

export function RoleGuard({ children, allowedRoles }: RoleGuardProps) {
  const router = useRouter();

  const {
    data: user,
    isPending,
    isFetchedAfterMount,
    isError,
    refetch,
  } = useCurrentUser();

  const checking = isPending || !isFetchedAfterMount;

  let destination: string | null = null;

  if (!checking && !isError) {
    if (!user || !user.active) {
      destination = "/login";
    } else if (!allowedRoles.includes(user.role)) {
      destination = getRoleHome(user.role);
    }
  }

  useEffect(() => {
    if (destination) {
      router.replace(destination);
    }
  }, [destination, router]);

  if (checking) {
    return <LoadingState message="Checking session..." />;
  }

  if (isError) {
    return (
      <div className="space-y-4 p-6">
        <ErrorState
          message="Unable to verify your session."
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  if (destination || !user || !user.active) {
    return <LoadingState message="Redirecting..." />;
  }

  return <Fragment key={user.id}>{children}</Fragment>;
}
