import type { CustomerRecord, CustomerStatus } from "@/lib/customer-records";
import { daysUntilExpiry, getServicesForPlatform } from "@/lib/customer-records";

export const CUSTOMER_STATUS_OPTIONS: { value: CustomerStatus; label: string }[] = [
  { value: "active", label: "Đang hoạt động" },
  { value: "paused", label: "Tạm dừng" },
  { value: "stopped", label: "Ngừng" },
];

export function formatMoneyInput(amount: number) {
  if (!amount) return "";
  return new Intl.NumberFormat("vi-VN").format(amount);
}

export function parseMoneyInput(raw: string) {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return 0;
  const n = Number(digits);
  return Number.isFinite(n) ? n : 0;
}

export function getCustomerDisplayName(
  row: Pick<CustomerRecord, "customerType" | "fullName" | "establishmentName">,
) {
  if (row.customerType === "company") {
    return row.establishmentName.trim() || row.fullName.trim() || "—";
  }
  return row.fullName.trim() || row.establishmentName.trim() || "—";
}

export function expiryTone(
  expiresAt: string | null,
  status: CustomerRecord["customerStatus"],
  reference = new Date(),
): "normal" | "warning" | "danger" {
  const n = daysUntilExpiry(expiresAt, reference);
  if (n === null) return "normal";
  if (n < 0 || status === "stopped") return "danger";
  if (n <= 30) return "warning";
  return "normal";
}

export function customerSearchText(row: CustomerRecord) {
  return [
    row.contractCode,
    row.fullName,
    row.contactPerson,
    row.establishmentName,
    row.taxId,
    row.industry,
    row.phone,
    row.email,
    row.platformLink,
    row.internalNotes,
    row.invoiceAddress,
    getServicesForPlatform(row.platform).find((item) => item.key === row.service)?.label || row.service,
  ]
    .join(" ")
    .toLowerCase();
}
