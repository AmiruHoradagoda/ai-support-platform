"use client";

import type { ReactNode } from "react";
import Chip from "@mui/material/Chip";

type BadgeVariant = "default" | "info" | "success" | "warning" | "danger";

type BadgeProps = {
  variant?: BadgeVariant;
  children: ReactNode;
};

const colors = {
  default: "default",
  info: "info",
  success: "success",
  warning: "warning",
  danger: "error",
} as const;

export function Badge({ variant = "default", children }: BadgeProps) {
  return (
    <Chip
      component="span"
      label={children}
      color={colors[variant]}
      variant="outlined"
      size="small"
    />
  );
}
