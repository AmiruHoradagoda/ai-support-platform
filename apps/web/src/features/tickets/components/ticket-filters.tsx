"use client";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

import {
  TICKET_STATUSES,
  TICKET_PRIORITIES,
  TICKET_CATEGORIES,
  TicketQueueParams,
} from "../types";

type Props = {
  params: TicketQueueParams;
  onApply: (formData: FormData) => void;
  showAssignment?: boolean;
};

export function TicketFilters({
  params,
  onApply,
  showAssignment = false,
}: Props) {
  const fields = [
    {
      name: "status",
      label: "Status",
      values: TICKET_STATUSES,
      value: params.status ?? "",
      allowAll: true,
    },
    {
      name: "priority",
      label: "Priority",
      values: TICKET_PRIORITIES,
      value: params.priority ?? "",
      allowAll: true,
    },
    {
      name: "category",
      label: "Category",
      values: TICKET_CATEGORIES,
      value: params.category ?? "",
      allowAll: true,
    },
    {
      name: "sortBy",
      label: "Sort by",
      values: ["createdAt", "updatedAt", "priority"],
      value: params.sortBy ?? "createdAt",
      allowAll: false,
    },
    {
      name: "sortOrder",
      label: "Order",
      values: ["asc", "desc"],
      value: params.sortOrder ?? "desc",
      allowAll: false,
    },
  ];

  const optionLabels: Record<string, string> = {
    createdAt: "Created date",
    updatedAt: "Updated date",
    priority: "Priority",
    asc: "Ascending",
    desc: "Descending",
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onApply(new FormData(event.currentTarget));
      }}
      className="flex flex-wrap items-end gap-3
        rounded-xl border border-border bg-surface p-4"
    >
      <div className="min-w-48 flex-1 space-y-1">
        <label htmlFor="search" className="text-sm">
          Search
        </label>

        <Input
          id="search"
          name="search"
          placeholder="Search tickets"
          defaultValue={params.search ?? ""}
          maxLength={150}
        />
      </div>

      {fields.map((field) => (
        <div key={field.name} className="space-y-1">
          <label htmlFor={field.name} className="text-sm">
            {field.label}
          </label>

          <select
            id={field.name}
            name={field.name}
            defaultValue={field.value}
            className="w-full rounded-lg border border-border
              bg-surface px-3 py-2 text-sm"
          >
            {field.allowAll && <option value="">All</option>}

            {field.values.map((value) => (
              <option key={value} value={value}>
                {optionLabels[value] ?? value.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </div>
      ))}
      {showAssignment && (
        <div>
          <label className="mb-1 block text-sm font-medium">Assignment</label>

          <select
            name="assignment"
            defaultValue={params.assignment ?? ""}
            className="w-full rounded-md border border-border bg-surface p-2"
          >
            <option value="">All tickets</option>
            <option value="assigned">Assigned</option>
            <option value="unassigned">Unassigned</option>
          </select>
        </div>
      )}
      <Button type="submit">Apply filters</Button>
    </form>
  );
}
