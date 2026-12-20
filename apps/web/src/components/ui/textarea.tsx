import type { ComponentProps } from "react";

type TextareaProps = ComponentProps<"textarea">;

export function Textarea({ className = "", ...props }: TextareaProps) {
  return (
    <textarea
      {...props}
      className={`w-full rounded-lg border border-border
        bg-surface px-3 py-2 text-sm
        outline-none placeholder:text-muted
        focus:border-primary focus:ring-2
        focus:ring-primary/20
        aria-invalid:border-danger
        disabled:opacity-50 ${className}`}
    />
  );
}
