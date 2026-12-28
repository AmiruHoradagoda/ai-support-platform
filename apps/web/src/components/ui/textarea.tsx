"use client";

import type { ComponentProps } from "react";
import OutlinedInput from "@mui/material/OutlinedInput";

type TextareaProps = ComponentProps<"textarea">;

export function Textarea({
  ref,
  className,
  id,
  name,
  value,
  defaultValue,
  disabled,
  required,
  readOnly,
  placeholder,
  autoFocus,
  rows = 3,
  onChange,
  onBlur,
  onFocus,
  "aria-invalid": ariaInvalid,
  ...inputProps
}: TextareaProps) {
  return (
    <OutlinedInput
      id={id}
      name={name}
      value={value}
      defaultValue={defaultValue}
      disabled={disabled}
      required={required}
      readOnly={readOnly}
      placeholder={placeholder}
      autoFocus={autoFocus}
      onChange={onChange}
      onBlur={onBlur}
      onFocus={onFocus}
      inputRef={ref}
      error={ariaInvalid === true || ariaInvalid === "true"}
      multiline
      rows={rows}
      fullWidth
      size="small"
      className={className}
      inputProps={{
        ...inputProps,
        "aria-invalid": ariaInvalid,
      }}
    />
  );
}
