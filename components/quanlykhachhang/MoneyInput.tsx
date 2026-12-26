"use client";

import { formatMoneyInput, parseMoneyInput } from "@/lib/customer-ui";

type MoneyInputProps = {
  value: number;
  onChange: (amount: number) => void;
  className?: string;
  "aria-label"?: string;
  title?: string;
  placeholder?: string;
};

export function MoneyInput({
  value,
  onChange,
  className = "",
  title,
  placeholder = "0",
  "aria-label": ariaLabel,
}: MoneyInputProps) {
  return (
    <input
      type="text"
      inputMode="numeric"
      autoComplete="off"
      className={`money-input ${className}`.trim()}
      value={formatMoneyInput(value)}
      placeholder={placeholder}
      aria-label={ariaLabel}
      title={title}
      onChange={(e) => onChange(parseMoneyInput(e.target.value))}
    />
  );
}
