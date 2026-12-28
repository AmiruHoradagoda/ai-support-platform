"use client";

import type { ComponentProps } from "react";
import MuiButton from "@mui/material/Button";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

type ButtonProps = Omit<ComponentProps<"button">, "color"> & {
  variant?: ButtonVariant;
  isLoading?: boolean;
};

const variants = {
  primary: {
    variant: "contained",
    color: "primary",
  },
  secondary: {
    variant: "outlined",
    color: "secondary",
  },
  danger: {
    variant: "contained",
    color: "error",
  },
  ghost: {
    variant: "text",
    color: "inherit",
  },
} as const;

export function Button({
  variant = "primary",
  isLoading = false,
  disabled,
  children,
  className,
  type = "button",
  ...props
}: ButtonProps) {
  const config = variants[variant];

  return (
    <MuiButton
      {...props}
      component="button"
      variant={config.variant}
      color={config.color}
      type={type}
      disabled={disabled || isLoading}
      loading={isLoading}
      loadingPosition="start"
      aria-busy={isLoading || undefined}
      className={className}
    >
      {isLoading ? "Please wait..." : children}
    </MuiButton>
  );
}
