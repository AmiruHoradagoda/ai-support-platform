"use client";

import { useState } from "react";

import { Button, MenuItem, Stack, TextField } from "@mui/material";

import { useDebouncedCallback } from "@/hooks/use-debounced-callback";

import type { AgentListParams } from "../types";

type Props = {
  params: AgentListParams;
  onApply: (params: AgentListParams) => void;
};

export function AgentFilters({ params, onApply }: Props) {
  const [search, setSearch] = useState(params.search ?? "");

  function applyFilters(value: string, active: boolean | undefined) {
    onApply({
      page: 1,
      limit: params.limit,
      search: value.trim() || undefined,
      active,
    });
  }

  const { schedule, cancel } = useDebouncedCallback<string>((value) => {
    applyFilters(value, params.active);
  }, 400);

  return (
    <Stack
      direction={{ xs: "column", sm: "row" }}
      spacing={1.5}
      sx={{ alignItems: { xs: "stretch", sm: "center" } }}
    >
      <TextField
        size="small"
        placeholder="Search name or email"
        value={search}
        onChange={(event) => {
          const value = event.target.value;

          setSearch(value);

          if (!value.trim()) {
            cancel();
            applyFilters("", params.active);
          } else {
            schedule(value);
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            cancel();

            applyFilters(search, params.active);
          }
        }}
        slotProps={{
          htmlInput: {
            maxLength: 100,
            "aria-label": "Search support agents",
          },
        }}
        sx={{
          flex: 1,
          maxWidth: { sm: 340 },
        }}
      />

      <TextField
        select
        size="small"
        label="Status"
        value={params.active === undefined ? "" : String(params.active)}
        onChange={(event) => {
          cancel();

          const value = event.target.value;

          const active =
            value === "true" ? true : value === "false" ? false : undefined;

          applyFilters(search, active);
        }}
        sx={{ minWidth: 150 }}
      >
        <MenuItem value="">All statuses</MenuItem>

        <MenuItem value="true">Active</MenuItem>

        <MenuItem value="false">Disabled</MenuItem>
      </TextField>

      <Button
        size="small"
        disabled={!search && params.active === undefined}
        onClick={() => {
          cancel();
          setSearch("");
          applyFilters("", undefined);
        }}
      >
        Reset
      </Button>
    </Stack>
  );
}
