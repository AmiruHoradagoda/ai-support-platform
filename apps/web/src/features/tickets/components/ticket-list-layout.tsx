"use client";

import { useState } from "react";
import type { ReactNode } from "react";

import Drawer from "@mui/material/Drawer";
import MuiButton from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import Divider from "@mui/material/Divider";
import useMediaQuery from "@mui/material/useMediaQuery";

import FilterListOutlinedIcon from "@mui/icons-material/FilterListOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";

import { Input } from "@/components/ui/input";

import type { TicketQueueParams } from "../types";
import { TicketFilters } from "./ticket-filters";

type Props = {
  params: TicketQueueParams;
  onApply: (formData: FormData) => void;
  showAssignment?: boolean;
  children: ReactNode;
};

export function TicketListLayout({
  params,
  onApply,
  showAssignment = false,
  children,
}: Props) {
  const [filtersOpen, setFiltersOpen] = useState(false);

  const isWideScreen = useMediaQuery("(min-width: 90rem)");

  const activeFilterCount = [
    params.status,
    params.priority,
    params.category,
    showAssignment ? params.assignment : undefined,
  ].filter(Boolean).length;

  function handleSearch(formData: FormData) {
    const filterKeys = [
      "status",
      "priority",
      "category",
      "assignment",
      "sortBy",
      "sortOrder",
    ] as const;

    for (const key of filterKeys) {
      const value = params[key];

      if (value) {
        formData.set(key, value);
      }
    }

    onApply(formData);
  }

  function handleApplyFilters(formData: FormData) {
    onApply(formData);

    if (!isWideScreen) {
      setFiltersOpen(false);
    }
  }

  const filterPanel = (
    <div id="ticket-filter-panel" className="space-y-4">
      <div className="flex items-center justify-between">
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Filters
        </Typography>

        <IconButton
          size="small"
          aria-label="Close filters"
          onClick={() => setFiltersOpen(false)}
        >
          <CloseOutlinedIcon fontSize="small" />
        </IconButton>
      </div>

      <Divider />

      <TicketFilters
        key={JSON.stringify(params)}
        params={params}
        onApply={handleApplyFilters}
        showAssignment={showAssignment}
      />
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Table Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Search Form */}
        <form
          key={params.search ?? ""}
          className="flex min-w-0 flex-1 items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();

            handleSearch(new FormData(event.currentTarget));
          }}
        >
          <div className="w-full max-w-sm">
            <Input
              name="search"
              placeholder="Search tickets..."
              aria-label="Search tickets"
              defaultValue={params.search ?? ""}
              maxLength={150}
            />
          </div>

          <IconButton type="submit" aria-label="Submit search">
            <SearchOutlinedIcon />
          </IconButton>
        </form>

        {/* Filters Toggle */}
        <MuiButton
          type="button"
          variant={filtersOpen ? "contained" : "outlined"}
          startIcon={<FilterListOutlinedIcon />}
          aria-expanded={filtersOpen}
          aria-controls={filtersOpen ? "ticket-filter-panel" : undefined}
          onClick={() => setFiltersOpen((value) => !value)}
        >
          Filters
          {activeFilterCount > 0 && ` (${activeFilterCount})`}
        </MuiButton>
      </div>

      {/* Table + Desktop Filter Panel */}
      <div className="flex items-start gap-5">
        <div className="min-w-0 flex-1 space-y-4">{children}</div>

        {isWideScreen && filtersOpen && (
          <aside
            className="w-60 shrink-0
              border-l border-border pl-5"
          >
            {filterPanel}
          </aside>
        )}
      </div>

      {/* Mobile / Tablet Filter Drawer */}
      {!isWideScreen && (
        <Drawer
          anchor="right"
          open={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          slotProps={{
            paper: {
              sx: {
                width: 300,
                maxWidth: "90vw",
                p: 3,
              },
            },
          }}
        >
          {filterPanel}
        </Drawer>
      )}
    </div>
  );
}
