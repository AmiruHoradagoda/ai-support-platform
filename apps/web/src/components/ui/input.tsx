"use client";

import type { ComponentProps } from "react";
import OutlinedInput from "@mui/material/OutlinedInput";

type InputProps = ComponentProps<"input">;

export function Input({
  ref,
  className,
  id,
  name,
  type = "text",
  value,
  defaultValue,
  disabled,
  required,
  readOnly,
  placeholder,
  autoFocus,
  onChange,
  onBlur,
  onFocus,
  "aria-invalid": ariaInvalid,
  ...inputProps
}: InputProps) {
  return (
    <OutlinedInput
      id={id}
      name={name}
      type={type}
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
