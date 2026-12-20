"use client";

import { Fragment, useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import { useCurrentUser } from "../hooks/use-current-user";
import { getRoleHome } from "../utils/role-home";
import type { Role } from "../types";

import { Button } from "@/components/ui/button";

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
    return <p className="p-6">Checking session...</p>;
  }

  if (isError) {
    return (
      <div className="space-y-4 p-6">
        <p>Unable to verify your session.</p>

        <Button onClick={() => refetch()}>Try again</Button>
      </div>
    );
  }

  if (destination || !user || !user.active) {
    return <p className="p-6">Redirecting...</p>;
  }

  return <Fragment key={user.id}>{children}</Fragment>;
}
