"use client";

import type { CustomerRecord } from "@/lib/customer-records";
import {
  CUSTOMER_PLATFORMS,
  buildRenewalMessage,
  buildZaloRenewalUrl,
  daysUntilExpiry,
  formatVnd,
  getPackagesForService,
  getServicesForPlatform,
} from "@/lib/customer-records";
import { CUSTOMER_PAYMENT_METHODS } from "@/lib/customer-payment";
import { CUSTOMER_STATUS_OPTIONS, getCustomerDisplayName } from "@/lib/customer-ui";
import { MoneyInput } from "./MoneyInput";

type Props = {
  customer: CustomerRecord | null;
  open: boolean;
  onClose: () => void;
  onUpdate: (patch: Partial<CustomerRecord>) => void;
  onDuplicate: () => void;
  onDelete: () => void;
};

export function CustomerDetailDialog({
  customer,
  open,
  onClose,
  onUpdate,
  onDuplicate,
  onDelete,
}: Props) {
  if (!open || !customer) return null;

  const daysLeft = daysUntilExpiry(customer.expiresAt);
  const platformLabel =
    CUSTOMER_PLATFORMS.find((p) => p.key === customer.platform)?.label || customer.platform;
  const services = getServicesForPlatform(customer.platform);
  const packages = getPackagesForService(customer.platform, customer.service);

  const onZalo = () => {
    if (!customer.phone.trim()) {
      alert("Thiếu số điện thoại");
      return;
    }
    const msg = buildRenewalMessage(customer);
    window.open(buildZaloRenewalUrl(customer.phone, msg), "_blank", "noopener,noreferrer");
    onUpdate({ lastRenewalReminderAt: new Date().toISOString() });
  };

  return (
    <div className="dialog-backdrop" role="presentation" onClick={onClose}>
      <div
        className="dialog-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="kh-detail-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="dialog-head">
          <div>
            <h2 id="kh-detail-title">
              {customer.fullName.trim() || customer.establishmentName.trim()
                ? getCustomerDisplayName(customer)
                : "Thêm khách hàng"}
            </h2>
            <p className="muted">Toàn bộ thông tin khách hàng — thay đổi được lưu tự động.</p>
          </div>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Đóng
          </button>
        </header>

        <div className="dialog-body">
          <label className="field">
            <span>Mã số HĐ</span>
            <input
              className="input"
              value={customer.contractCode}
              onChange={(e) => onUpdate({ contractCode: e.target.value, contractBase: e.target.value })}
            />
          </label>

          <label className="field">
            <span>Họ và tên</span>
            <input
              className="input"
              value={customer.fullName}
              onChange={(e) => onUpdate({ fullName: e.target.value })}
              placeholder="Họ và tên khách hàng"
              autoFocus
            />
          </label>

          <label className="field">
            <span>Người liên hệ</span>
            <input
              className="input"
              value={customer.contactPerson}
              onChange={(e) => onUpdate({ contactPerson: e.target.value })}
            />
          </label>

          <label className="field">
            <span>Tên HKD / Công ty</span>
            <input
              className="input"
              value={customer.establishmentName}
              onChange={(e) => onUpdate({ establishmentName: e.target.value })}
              placeholder="Tên phòng khám, cửa hàng..."
            />
          </label>

          <label className="field">
            <span>Ngành nghề</span>
            <input
              className="input"
              value={customer.industry}
              onChange={(e) => onUpdate({ industry: e.target.value })}
              placeholder="VD: Nha khoa, Spa, TMĐT..."
            />
          </label>

          <div className="tax-box">
            <p className="tax-box-title">Thuế & hóa đơn</p>
            <label className="field">
              <span>Loại khách</span>
              <select
                className="input"
                value={customer.customerType}
                onChange={(e) =>
                  onUpdate({
                    customerType: e.target.value as CustomerRecord["customerType"],
                  })
                }
              >
                <option value="individual">Cá nhân</option>
                <option value="company">Công ty / HKD</option>
              </select>
            </label>
            <label className="field">
              <span>Mã số thuế</span>
              <input
                className="input"
                value={customer.taxId}
                onChange={(e) =>
                  onUpdate({
                    taxId: e.target.value,
                    customerType: e.target.value.trim() ? "company" : customer.customerType,
                  })
                }
              />
            </label>
            <label className="field">
              <span>Địa chỉ xuất hóa đơn</span>
              <input
                className="input"
                value={customer.invoiceAddress}
                onChange={(e) => onUpdate({ invoiceAddress: e.target.value })}
              />
            </label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={customer.needsVatInvoice}
                onChange={(e) => onUpdate({ needsVatInvoice: e.target.checked })}
              />
              <span>Xuất hóa đơn VAT</span>
            </label>
          </div>

          <label className="field">
            <span>Số liên hệ</span>
            <input
              className="input"
              value={customer.phone}
              onChange={(e) => onUpdate({ phone: e.target.value })}
              placeholder="09xx xxx xxx"
            />
          </label>

          <label className="field">
            <span>Gmail</span>
            <input
              className="input"
              value={customer.email}
              onChange={(e) => onUpdate({ email: e.target.value })}
              placeholder="email@..."
            />
          </label>

          <label className="field">
            <span>Trạng thái KH</span>
            <select
              className="input"
              value={customer.customerStatus}
              onChange={(e) =>
                onUpdate({
                  customerStatus: e.target.value as CustomerRecord["customerStatus"],
                })
              }
            >
              {CUSTOMER_STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Nền tảng</span>
            <select
              className="input"
              value={customer.platform}
              onChange={(e) => {
                const platform = e.target.value as CustomerRecord["platform"];
                const nextService = getServicesForPlatform(platform)[0]?.key || "";
                const nextPkg = getPackagesForService(platform, nextService)[0]?.key || "";
                onUpdate({ platform, service: nextService, subscriptionPackage: nextPkg });
              }}
            >
              {CUSTOMER_PLATFORMS.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Dịch vụ đăng ký</span>
            <select
              className="input"
              value={customer.service}
              onChange={(e) => {
                const service = e.target.value;
                const nextPkg = getPackagesForService(customer.platform, service)[0]?.key || "";
                onUpdate({ service, subscriptionPackage: nextPkg });
              }}
            >
              {services.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Gói đăng ký</span>
            <select
              className="input"
              value={customer.subscriptionPackage}
              onChange={(e) => onUpdate({ subscriptionPackage: e.target.value })}
            >
              {packages.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label} — {formatVnd(p.price)}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Ngày đăng ký</span>
            <input
              type="date"
              className="input"
              value={customer.registeredAt || ""}
              onChange={(e) => onUpdate({ registeredAt: e.target.value || null })}
            />
          </label>

          <label className="field">
            <span>Ngày hết hạn</span>
            <input
              type="date"
              className="input"
              value={customer.expiresAt || ""}
              onChange={(e) => onUpdate({ expiresAt: e.target.value || null })}
            />
            <button
              type="button"
              className={`btn-chip ${!customer.expiresAt ? "active" : ""}`}
              onClick={() => onUpdate({ expiresAt: null })}
            >
              Không có ngày hết hạn
            </button>
            {daysLeft !== null && (
              <p className={daysLeft <= 3 ? "warn-text" : "muted"}>
                {daysLeft < 0 ? `Quá ${Math.abs(daysLeft)} ngày` : `Còn ${daysLeft} ngày`}
              </p>
            )}
          </label>

          <label className="field">
            <span>Link nền tảng</span>
            <input
              className="input"
              value={customer.platformLink}
              onChange={(e) => onUpdate({ platformLink: e.target.value })}
              placeholder="https://..."
            />
          </label>

          <label className="field">
            <span>Số tiền đã thanh toán</span>
            <MoneyInput
              className="input"
              value={customer.amountPaid}
              aria-label="Số tiền đã thanh toán"
              onChange={(amount) => onUpdate({ amountPaid: amount })}
            />
            <p className="muted">{formatVnd(customer.amountPaid)}</p>
          </label>

          <label className="field">
            <span>Số tiền chưa thanh toán</span>
            <MoneyInput
              className="input"
              value={customer.amountUnpaid}
              aria-label="Số tiền chưa thanh toán"
              onChange={(amount) => onUpdate({ amountUnpaid: amount })}
            />
            <p className="muted">{formatVnd(customer.amountUnpaid)}</p>
          </label>

          <label className="field">
            <span>Hình thức thanh toán</span>
            <select
              className="input"
              value={customer.paymentMethod}
              onChange={(e) =>
                onUpdate({
                  paymentMethod: e.target.value as CustomerRecord["paymentMethod"],
                })
              }
            >
              {CUSTOMER_PAYMENT_METHODS.map((method) => (
                <option key={method.value} value={method.value}>
                  {method.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Ghi chú nội bộ</span>
            <textarea
              className="input"
              rows={3}
              value={customer.internalNotes}
              onChange={(e) => onUpdate({ internalNotes: e.target.value })}
            />
          </label>

          <label className="check-row box">
            <input
              type="checkbox"
              checked={customer.renewalReminderEnabled}
              onChange={(e) => onUpdate({ renewalReminderEnabled: e.target.checked })}
            />
            <span>Nhắc gia hạn qua Zalo (trước 3 ngày hết hạn)</span>
          </label>

          <div className="meta-box">
            <p>
              Nền tảng: <strong>{platformLabel}</strong>
            </p>
            {customer.lastRenewalReminderAt && (
              <p>
                Đã nhắc Zalo:{" "}
                <strong>{new Date(customer.lastRenewalReminderAt).toLocaleString("vi-VN")}</strong>
              </p>
            )}
          </div>
        </div>

        <footer className="dialog-foot">
          <button type="button" className="btn btn-sky" onClick={onZalo}>
            Nhắc Zalo
          </button>
          <div className="dialog-foot-row">
            <button
              type="button"
              className="btn btn-violet-outline"
              onClick={() => {
                onDuplicate();
                onClose();
              }}
            >
              Nhân bản
            </button>
            <button
              type="button"
              className="btn btn-danger-outline"
              onClick={() => {
                if (confirm(`Xóa khách ${getCustomerDisplayName(customer)}?`)) {
                  onDelete();
                  onClose();
                }
              }}
            >
              Xóa
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
