"use client";

import Paper from "@mui/material/Paper";
import Select from "@mui/material/Select";

import { Input } from "@/components/ui/input";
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
      onSubmit={(event) => {
        event.preventDefault();

        onApply(new FormData(event.currentTarget));
      }}
    >
      <Paper
        variant="outlined"
        className="grid grid-cols-1 items-end gap-4
          p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      >
        {/* Search */}
        <div className="space-y-2 sm:col-span-2">
          <label htmlFor="ticket-filter-search" className="text-sm font-medium">
            Search
          </label>

          <Input
            id="ticket-filter-search"
            name="search"
            placeholder="Search tickets"
            defaultValue={params.search ?? ""}
            maxLength={150}
          />
        </div>

        {/* Filter Fields */}
        {fields.map((field) => {
          const inputId = `ticket-filter-${field.name}`;

          return (
            <div key={field.name} className="space-y-2">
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

        {/* Actions */}
        <div className="flex gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={(event) => {
              event.currentTarget.form?.reset();

              onApply(new FormData());
            }}
          >
            Clear
          </Button>

          <Button type="submit" className="flex-1">
            Apply filters
          </Button>
        </div>
      </Paper>
    </form>
  );
}
