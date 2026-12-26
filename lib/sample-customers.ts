import type { CustomerRecord } from "@/lib/customer-records";

/** Khách đang hiện trên trang mẫu quanlykhachhang-liart.vercel.app */
export const SAMPLE_CUSTOMER_PHONES = ["0909123456", "0912333444", "0987654321"] as const;

export function buildSampleCustomers(now = new Date()): CustomerRecord[] {
  const stamp = now.toISOString();
  return [
    {
      id: "sample-1",
      contractBase: "100100",
      contractCode: "100100S",
      customerType: "individual",
      fullName: "Nguyễn Thị Lan",
      contactPerson: "Nguyễn Thị Lan",
      establishmentName: "Nha khoa Smile",
      taxId: "",
      invoiceAddress: "",
      needsVatInvoice: false,
      customerStatus: "active",
      internalNotes: "Khách thân — ưu tiên phản hồi nhanh",
      industry: "Nha khoa",
      phone: "0909123456",
      email: "lan.smile@gmail.com",
      platform: "facebook",
      service: "cham-soc",
      subscriptionPackage: "fb-cs-15",
      registeredAt: "2026-09-09",
      expiresAt: "2026-12-28",
      platformLink: "https://facebook.com/nhakhoasmile",
      amountPaid: 4500000,
      amountUnpaid: 0,
      paymentMethod: "bank_company",
      renewalReminderEnabled: true,
      lastRenewalReminderAt: null,
      createdAt: stamp,
      updatedAt: stamp,
    },
    {
      id: "sample-2",
      contractBase: "100101",
      contractCode: "100101W",
      customerType: "company",
      fullName: "Trần Minh Quân",
      contactPerson: "Trần Minh Quân",
      establishmentName: "Spa Aura Beauty",
      taxId: "0312345678",
      invoiceAddress: "12 Nguyễn Huệ, Q.1, TP.HCM",
      needsVatInvoice: true,
      customerStatus: "active",
      internalNotes: "",
      industry: "Spa",
      phone: "0912333444",
      email: "quan@aurabeauty.vn",
      platform: "website",
      service: "thiet-ke",
      subscriptionPackage: "web-std",
      registeredAt: "2026-12-06",
      expiresAt: null,
      platformLink: "https://aurabeauty.vn",
      amountPaid: 10000000,
      amountUnpaid: 5000000,
      paymentMethod: "bank_company",
      renewalReminderEnabled: false,
      lastRenewalReminderAt: null,
      createdAt: stamp,
      updatedAt: stamp,
    },
    {
      id: "sample-3",
      contractBase: "100102",
      contractCode: "100102G",
      customerType: "company",
      fullName: "Lê Hoàng",
      contactPerson: "Lê Hoàng",
      establishmentName: "ID HOME Nội Thất",
      taxId: "0309988776",
      invoiceAddress: "88 Cách Mạng Tháng 8, Q.3",
      needsVatInvoice: true,
      customerStatus: "active",
      internalNotes: "Gia hạn QC Maps",
      industry: "Nội thất",
      phone: "0987654321",
      email: "hoang@idhome.vn",
      platform: "googlemaps",
      service: "quang-cao",
      subscriptionPackage: "gads",
      registeredAt: "2026-09-17",
      expiresAt: "2026-12-21",
      platformLink: "https://maps.google.com/?cid=idhome",
      amountPaid: 3000000,
      amountUnpaid: 3000000,
      paymentMethod: "cash",
      renewalReminderEnabled: true,
      lastRenewalReminderAt: null,
      createdAt: stamp,
      updatedAt: stamp,
    },
  ];
}

function digits(phone: string) {
  return phone.replace(/\D/g, "");
}

export function mergeSampleCustomers(existing: CustomerRecord[], now = new Date()): CustomerRecord[] {
  const phones = new Set(existing.map((row) => digits(row.phone)).filter(Boolean));
  const ids = new Set(existing.map((row) => row.id));
  const missing = buildSampleCustomers(now).filter(
    (row) => !ids.has(row.id) && !phones.has(digits(row.phone)),
  );
  return missing.length ? [...existing, ...missing] : existing;
}
