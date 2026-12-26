"use client";

import { Button } from "@/components/ui/button";
import type { AgentListParams } from "../types";

type Props = {
  params: AgentListParams;

  onApply: (params: AgentListParams) => void;
};

export function AgentFilters({ params, onApply }: Props) {
  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(event) => {
        event.preventDefault();

        const formData = new FormData(event.currentTarget);

        const search = String(formData.get("search") ?? "").trim();

        const active = formData.get("active");

        onApply({
          page: 1,
          limit: params.limit,

          search: search || undefined,

          active:
            active === "true" ? true : active === "false" ? false : undefined,
        });
      }}
    >
      <label className="flex flex-1 flex-col gap-1 text-sm">
        Search
        <input
          name="search"
          defaultValue={params.search ?? ""}
          maxLength={100}
          placeholder="Search name or email"
          className="rounded-md border border-border p-2"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Status
        <select
          name="active"
          defaultValue={
            params.active === undefined ? "" : String(params.active)
          }
          className="rounded-md border border-border p-2"
        >
          <option value="">All statuses</option>
          <option value="true">Active</option>
          <option value="false">Disabled</option>
        </select>
      </label>

      <Button type="submit">Apply Filters</Button>
    </form>
  );
}
