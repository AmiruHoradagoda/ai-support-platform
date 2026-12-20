import type { ComponentProps } from "react";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

type ButtonProps = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  isLoading?: boolean;
};

const variants = {
  primary: "bg-primary text-primary-foreground hover:bg-blue-700",
  secondary: "border border-border bg-surface hover:bg-slate-50",
  danger: "bg-danger text-white hover:bg-red-700",
  ghost: "hover:bg-slate-100",
};

export function Button({
  variant = "primary",
  isLoading = false,
  disabled,
  children,
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || isLoading}
      className={`rounded-lg px-4 py-2 text-sm font-medium
        transition-colors focus-visible:outline-2
        focus-visible:outline-offset-2
        focus-visible:outline-primary
        disabled:cursor-not-allowed disabled:opacity-50
        ${variants[variant]} ${className}`}
    >
      {isLoading ? "Please wait..." : children}
    </button>
  );
}
