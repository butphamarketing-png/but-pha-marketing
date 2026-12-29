import type { Metadata } from "next";
import { CustomerApp } from "@/components/quanlykhachhang/CustomerApp";
import "./quanlykhachhang.css";

export const metadata: Metadata = {
  title: "Quản lý khách hàng",
  robots: { index: false, follow: false },
};

export default function QuanLyKhachHangLayout({ children }: { children: React.ReactNode }) {
  return <CustomerApp>{children}</CustomerApp>;
}
