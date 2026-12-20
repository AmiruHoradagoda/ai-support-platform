import type { ReactNode } from "react";

type BadgeVariant = "default" | "info" | "success" | "warning" | "danger";

const variants = {
  default: "bg-slate-100 text-slate-700",
  info: "bg-blue-100 text-blue-700",
  success: "bg-green-100 text-green-700",
  warning: "bg-amber-100 text-amber-800",
  danger: "bg-red-100 text-red-700",
};

export function Badge({
  variant = "default",
  children,
}: {
  variant?: BadgeVariant;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5
        py-1 text-xs font-medium ${variants[variant]}`}
    >
      {children}
    </span>
  );
}
