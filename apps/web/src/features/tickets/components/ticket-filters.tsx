"use client";

import Select from "@mui/material/Select";

import { Button } from "@/components/ui/button";

import {
  TICKET_STATUSES,
  TICKET_PRIORITIES,
  TICKET_CATEGORIES,
  type TicketQueueParams,
} from "../types";

type Props = {
  params: TicketQueueParams;
  onApply: (formData: FormData) => void;
  showAssignment?: boolean;
};

type FilterField = {
  name: string;
  label: string;
  values: readonly string[];
  value: string;
  allLabel?: string;
};

export function TicketFilters({
  params,
  onApply,
  showAssignment = false,
}: Props) {
  const fields: FilterField[] = [
    {
      name: "status",
      label: "Status",
      values: TICKET_STATUSES,
      value: params.status ?? "",
      allLabel: "All statuses",
    },
    {
      name: "priority",
      label: "Priority",
      values: TICKET_PRIORITIES,
      value: params.priority ?? "",
      allLabel: "All priorities",
    },
    {
      name: "category",
      label: "Category",
      values: TICKET_CATEGORIES,
      value: params.category ?? "",
      allLabel: "All categories",
    },
    {
      name: "sortBy",
      label: "Sort by",
      values: ["createdAt", "updatedAt", "priority"],
      value: params.sortBy ?? "createdAt",
    },
    {
      name: "sortOrder",
      label: "Order",
      values: ["asc", "desc"],
      value: params.sortOrder ?? "desc",
    },
  ];

  if (showAssignment) {
    fields.push({
      name: "assignment",
      label: "Assignment",
      values: ["assigned", "unassigned"],
      value: params.assignment ?? "",
      allLabel: "All tickets",
    });
  }

  const optionLabels: Record<string, string> = {
    createdAt: "Created date",
    updatedAt: "Updated date",
    priority: "Priority",
    asc: "Ascending",
    desc: "Descending",
    assigned: "Assigned",
    unassigned: "Unassigned",
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        onApply(new FormData(event.currentTarget));
      }}
    >
      <input type="hidden" name="search" value={params.search ?? ""} />

      {fields.map((field) => {
        const inputId = `ticket-filter-${field.name}`;

        return (
          <div key={field.name} className="space-y-1.5">
            <label htmlFor={inputId} className="text-sm font-medium">
              {field.label}
            </label>

            <Select
              native
              fullWidth
              size="small"
              defaultValue={field.value}
              inputProps={{
                id: inputId,
                name: field.name,
              }}
            >
              {field.allLabel && <option value="">{field.allLabel}</option>}

              {field.values.map((value) => (
                <option key={value} value={value}>
                  {optionLabels[value] ?? value.replace(/_/g, " ")}
                </option>
              ))}
            </Select>
          </div>
        );
      })}

      <div className="space-y-2 pt-4">
        <Button type="submit" className="w-full">
          Apply filters
        </Button>

        <Button
          type="button"
          variant="ghost"
          className="w-full"
          onClick={(event) => {
            event.currentTarget.form?.reset();

            const formData = new FormData();

            formData.set("search", params.search ?? "");

            onApply(formData);
          }}
        >
          Reset filters
        </Button>
      </div>
    </form>
  );
}
