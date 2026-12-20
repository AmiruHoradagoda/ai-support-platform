"use client";

import { useQuery } from "@tanstack/react-query";

import { ApiError } from "@/lib/api/api-error";

import {
  CURRENT_USER_QUERY_KEY,
  getCurrentUser,
} from "../api/get-current-user";

export function useCurrentUser() {
  return useQuery({
    queryKey: CURRENT_USER_QUERY_KEY,

    queryFn: async ({ signal }) => {
      try {
        return await getCurrentUser(signal);
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          return null;
        }

        throw error;
      }
    },

    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: "always",
    refetchOnMount: "always",
  });
}
