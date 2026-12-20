"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { z } from "zod";

import {
  TICKET_STATUSES,
  TICKET_PRIORITIES,
  TICKET_CATEGORIES,
  TicketQueueParams,
} from "../types";

const paramsSchema = z.object({
  page: z.coerce.number().int().min(1).max(100000).catch(1),

  limit: z.coerce.number().int().min(1).max(100).catch(10),

  status: z.enum(TICKET_STATUSES).optional().catch(undefined),

  priority: z.enum(TICKET_PRIORITIES).optional().catch(undefined),

  category: z.enum(TICKET_CATEGORIES).optional().catch(undefined),

  search: z.string().trim().max(150).optional().catch(undefined),

  sortBy: z.enum(["createdAt", "updatedAt", "priority"]).catch("createdAt"),

  sortOrder: z.enum(["asc", "desc"]).catch("desc"),
});

export function useTicketListParams(includeAssignment = false) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const baseParams = paramsSchema.parse(
    Object.fromEntries(searchParams.entries()),
  );

  const params: TicketQueueParams = {
    ...baseParams,
  };

  if (includeAssignment) {
    const assignment = searchParams.get("assignment");

    if (assignment === "assigned" || assignment === "unassigned") {
      params.assignment = assignment;
    }
  }
  function navigate(query: URLSearchParams) {
    router.replace(`${pathname}?${query.toString()}`, { scroll: false });
  }

  function applyFilters(formData: FormData) {
    const query = new URLSearchParams({
      page: "1",
      limit: String(params.limit),
    });

    for (const [key, value] of formData.entries()) {
      if (typeof value === "string" && value.trim()) {
        query.set(key, value.trim());
      }
    }

    navigate(query);
  }

  function changePage(page: number) {
    const query = new URLSearchParams(searchParams.toString());

    query.set("page", String(page));

    navigate(query);
  }

  return {
    params,
    applyFilters,
    changePage,
  };
}
