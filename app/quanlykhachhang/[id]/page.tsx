import { CustomerDetailPage } from "@/components/quanlykhachhang/CustomerDetailPage";

export default async function QuanLyKhachHangDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CustomerDetailPage customerId={decodeURIComponent(id)} />;
}
