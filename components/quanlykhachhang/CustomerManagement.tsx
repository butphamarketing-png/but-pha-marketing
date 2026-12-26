"use client";

import { useEffect, useMemo, useState, type MouseEvent } from "react";
import type { CustomerRecord } from "@/lib/customer-records";
import {
  CUSTOMER_PLATFORMS,
  daysUntilExpiry,
  formatPackageDisplay,
  formatVnd,
  getPackagesForService,
  getServicesForPlatform,
} from "@/lib/customer-records";
import { CUSTOMER_STATUS_OPTIONS, customerSearchText, expiryTone } from "@/lib/customer-ui";
import { useCustomers } from "./useCustomers";
import { CustomerDetailDialog } from "./CustomerDetailDialog";
import { MoneyInput } from "./MoneyInput";

type LifecycleFilter = "all" | "unverified" | "active" | "expired";

const FILTERS: { key: LifecycleFilter; label: string; hint: string }[] = [
  { key: "all", label: "Tất cả", hint: "Toàn bộ khách" },
  { key: "unverified", label: "Chưa xác thật", hint: "Thiếu tên và SĐT" },
  { key: "active", label: "Đang hoạt động", hint: "Còn hạn / đang chạy" },
  { key: "expired", label: "Đã hết hạn", hint: "Quá hạn hoặc đã ngừng" },
];

function stopRowClick(e: MouseEvent) {
  e.stopPropagation();
}

function lifecycleOf(row: CustomerRecord): Exclude<LifecycleFilter, "all"> {
  if (!row.fullName.trim() && !row.phone.trim()) return "unverified";
  const days = daysUntilExpiry(row.expiresAt);
  if (days !== null && days < 0) return "expired";
  if (row.customerStatus === "stopped") return "expired";
  return "active";
}

export function CustomerManagement() {
  const {
    customers,
    saveStatus,
    loadError,
    ready,
    saveNow,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    duplicateCustomer,
    dueReminders,
  } = useCustomers(true);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<LifecycleFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dialogId, setDialogId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const highlight = params.get("highlight");
    if (!highlight || customers.length === 0) return;
    setSelectedId(highlight);
    requestAnimationFrame(() => {
      document.getElementById(`customer-row-${highlight}`)?.scrollIntoView({
        block: "center",
        behavior: "smooth",
      });
    });
  }, [customers.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const typing =
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        (e.target as HTMLElement)?.isContentEditable;

      if (e.key === "Escape" && dialogId) {
        setDialogId(null);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveNow();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "n" && !typing) {
        e.preventDefault();
        const row = addCustomer();
        setSelectedId(row.id);
        setDialogId(row.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [addCustomer, dialogId, saveNow]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = customers.filter((row) => {
      if (filter !== "all" && lifecycleOf(row) !== filter) return false;
      if (!q) return true;
      return customerSearchText(row).includes(q);
    });
    return [...rows].sort((a, b) => {
      const da = daysUntilExpiry(a.expiresAt);
      const db = daysUntilExpiry(b.expiresAt);
      const aa = da === null ? Number.MAX_SAFE_INTEGER : da;
      const bb = db === null ? Number.MAX_SAFE_INTEGER : db;
      return aa - bb;
    });
  }, [customers, search, filter]);

  const selected = customers.find((c) => c.id === dialogId) ?? null;
  const hasActiveFilters = filter !== "all" || search.trim().length > 0;
  const saveLabel =
    saveStatus === "saving"
      ? "Đang lưu…"
      : saveStatus === "dirty"
        ? "Chưa lưu"
        : saveStatus === "error"
          ? "Lỗi lưu"
          : "Đã lưu";

  const openDetail = (id: string) => {
    setSelectedId(id);
    setDialogId(id);
  };

  const handleAdd = () => {
    const row = addCustomer();
    setSelectedId(row.id);
    setDialogId(row.id);
  };

  const clearFilters = () => {
    setSearch("");
    setFilter("all");
  };

  if (!ready) {
    return <p className="muted">Đang tải danh sách khách hàng…</p>;
  }

  return (
    <div className="kh-page">
      {loadError && <div className="banner warn">{loadError}</div>}
      {dueReminders.length > 0 && (
        <div className="banner warn">
          <strong>{dueReminders.length}</strong> khách sắp hết hạn (≤ 3 ngày).
        </div>
      )}

      <div className="kh-toolbar">
        <div className="search-wrap">
          <input
            className="search"
            placeholder="Tìm tên, SĐT, MST, mã HĐ, email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Tìm kiếm khách hàng"
          />
          {search.trim() && (
            <button type="button" className="search-clear" aria-label="Xóa tìm kiếm" onClick={() => setSearch("")}>
              ×
            </button>
          )}
        </div>
        <div className="filter-chips" role="tablist" aria-label="Lọc vòng đời">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={filter === f.key}
              className={`chip ${filter === f.key ? "active" : ""}`}
              title={f.hint}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="toolbar-meta">
          {hasActiveFilters && (
            <button type="button" className="link-btn" onClick={clearFilters}>
              Xóa bộ lọc
            </button>
          )}
          <span className="result-count">
            {filtered.length}/{customers.length} khách
          </span>
          <span
            className={`save-pill ${
              saveStatus === "dirty" || saveStatus === "error"
                ? "dirty"
                : saveStatus === "saving"
                  ? "saving"
                  : "saved"
            }`}
          >
            {saveLabel}
          </span>
        </div>
      </div>

      <div className="table-wrap">
        <table className="kh-table">
          <thead>
            <tr>
              <th className="col-sticky col-stt">#</th>
              <th className="col-sticky col-name">Họ và tên KH</th>
              <th className="col-wide">Tên HKD / Công ty</th>
              <th>Ngành nghề</th>
              <th className="col-phone">Số liên hệ</th>
              <th>Nền tảng</th>
              <th>Dịch vụ</th>
              <th className="col-pkg">Gói đăng ký</th>
              <th>Ngày ĐK</th>
              <th className="col-expiry">Ngày hết hạn</th>
              <th className="col-wide">Link nền tảng</th>
              <th className="col-money">Đã TT</th>
              <th>Trạng thái</th>
              <th className="col-check" title="Nhắc gia hạn Zalo">
                Nhắc ZH
              </th>
              <th>Mã HĐ</th>
              <th>Mã số thuế</th>
              <th className="col-wide">Gmail</th>
              <th className="col-money">Chưa TT</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={18} className="empty">
                  {customers.length === 0 ? (
                    "Chưa có khách hàng."
                  ) : (
                    <div className="empty-box">
                      <p>Không có kết quả phù hợp bộ lọc.</p>
                      <button type="button" className="btn btn-ghost" onClick={clearFilters}>
                        Xóa bộ lọc
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ) : (
              filtered.map((row, index) => {
                const days = daysUntilExpiry(row.expiresAt);
                const tone = expiryTone(row.expiresAt, row.customerStatus);
                const urgent = days !== null && days <= 3 && days >= 0;
                const services = getServicesForPlatform(row.platform);
                const packages = getPackagesForService(row.platform, row.service);

                return (
                  <tr
                    key={row.id}
                    id={`customer-row-${row.id}`}
                    className={`${selectedId === row.id ? "selected" : ""} ${
                      urgent && row.renewalReminderEnabled ? "urgent" : ""
                    }`}
                    onClick={() => setSelectedId(row.id)}
                    onDoubleClick={() => openDetail(row.id)}
                  >
                    <td
                      className="col-sticky col-stt"
                      title="Mở chi tiết"
                      onClick={(e) => {
                        e.stopPropagation();
                        openDetail(row.id);
                      }}
                    >
                      {index + 1}
                    </td>
                    <td className="col-sticky col-name" onClick={stopRowClick}>
                      <input
                        className="cell"
                        value={row.fullName}
                        placeholder="Họ và tên"
                        onChange={(e) => updateCustomer(row.id, { fullName: e.target.value })}
                        aria-label="Họ và tên khách hàng"
                      />
                    </td>
                    <td className="col-wide" onClick={stopRowClick}>
                      <input
                        className="cell"
                        value={row.establishmentName}
                        placeholder="Tên cơ sở / công ty"
                        onChange={(e) => updateCustomer(row.id, { establishmentName: e.target.value })}
                      />
                    </td>
                    <td onClick={stopRowClick}>
                      <input
                        className="cell"
                        value={row.industry}
                        placeholder="Ngành"
                        onChange={(e) => updateCustomer(row.id, { industry: e.target.value })}
                      />
                    </td>
                    <td className="col-phone" onClick={stopRowClick}>
                      <input
                        className="cell"
                        value={row.phone}
                        placeholder="09…"
                        onChange={(e) => updateCustomer(row.id, { phone: e.target.value })}
                      />
                    </td>
                    <td onClick={stopRowClick}>
                      <select
                        className="cell"
                        value={row.platform}
                        aria-label="Nền tảng"
                        onChange={(e) => {
                          const platform = e.target.value as CustomerRecord["platform"];
                          const service = getServicesForPlatform(platform)[0]?.key || "";
                          const subscriptionPackage = getPackagesForService(platform, service)[0]?.key || "";
                          updateCustomer(row.id, { platform, service, subscriptionPackage });
                        }}
                      >
                        {CUSTOMER_PLATFORMS.map((p) => (
                          <option key={p.key} value={p.key}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td onClick={stopRowClick}>
                      <select
                        className="cell"
                        value={row.service}
                        aria-label="Dịch vụ"
                        onChange={(e) => {
                          const service = e.target.value;
                          const subscriptionPackage = getPackagesForService(row.platform, service)[0]?.key || "";
                          updateCustomer(row.id, { service, subscriptionPackage });
                        }}
                      >
                        {services.map((s) => (
                          <option key={s.key} value={s.key}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="col-pkg" onClick={stopRowClick}>
                      <select
                        className="cell"
                        value={row.subscriptionPackage}
                        aria-label="Gói đăng ký"
                        onChange={(e) => updateCustomer(row.id, { subscriptionPackage: e.target.value })}
                        title={formatPackageDisplay(row.platform, row.service, row.subscriptionPackage)}
                      >
                        {packages.map((p) => (
                          <option key={p.key} value={p.key}>
                            {p.label}
                          </option>
                        ))}
                        {row.subscriptionPackage &&
                          !packages.some((p) => p.key === row.subscriptionPackage) && (
                            <option value={row.subscriptionPackage}>{row.subscriptionPackage}</option>
                          )}
                      </select>
                    </td>
                    <td onClick={stopRowClick}>
                      <input
                        type="date"
                        className="cell"
                        value={row.registeredAt || ""}
                        aria-label="Ngày đăng ký"
                        onChange={(e) => updateCustomer(row.id, { registeredAt: e.target.value || null })}
                      />
                    </td>
                    <td className="col-expiry" onClick={stopRowClick}>
                      <input
                        type="date"
                        className={`cell tone-${tone}`}
                        value={row.expiresAt || ""}
                        aria-label="Ngày hết hạn"
                        onChange={(e) => updateCustomer(row.id, { expiresAt: e.target.value || null })}
                        title={
                          days === null
                            ? "Không hết hạn"
                            : days < 0
                              ? `Quá ${Math.abs(days)} ngày`
                              : `Còn ${days} ngày`
                        }
                      />
                    </td>
                    <td className="col-wide" onClick={stopRowClick}>
                      <input
                        className="cell"
                        value={row.platformLink}
                        placeholder="https://"
                        onChange={(e) => updateCustomer(row.id, { platformLink: e.target.value })}
                      />
                    </td>
                    <td className="col-money" onClick={stopRowClick}>
                      <MoneyInput
                        className="cell"
                        value={row.amountPaid}
                        aria-label="Số tiền đã thanh toán"
                        title={formatVnd(row.amountPaid)}
                        onChange={(amount) => updateCustomer(row.id, { amountPaid: amount })}
                      />
                    </td>
                    <td onClick={stopRowClick}>
                      <select
                        className="cell"
                        value={row.customerStatus}
                        aria-label="Trạng thái khách hàng"
                        onChange={(e) =>
                          updateCustomer(row.id, {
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
                    </td>
                    <td onClick={stopRowClick} className="center col-check">
                      <input
                        type="checkbox"
                        checked={row.renewalReminderEnabled}
                        title="Nhắc gia hạn qua Zalo"
                        aria-label="Bật nhắc gia hạn Zalo"
                        onChange={(e) =>
                          updateCustomer(row.id, {
                            renewalReminderEnabled: e.target.checked,
                          })
                        }
                      />
                    </td>
                    <td onClick={stopRowClick}>
                      <input
                        className="cell"
                        value={row.contractCode}
                        aria-label="Mã hợp đồng"
                        onChange={(e) =>
                          updateCustomer(row.id, { contractCode: e.target.value, contractBase: e.target.value })
                        }
                      />
                    </td>
                    <td onClick={stopRowClick}>
                      <input
                        className="cell"
                        value={row.taxId}
                        placeholder="MST"
                        onChange={(e) =>
                          updateCustomer(row.id, {
                            taxId: e.target.value,
                            customerType: e.target.value.trim() ? "company" : row.customerType,
                          })
                        }
                      />
                    </td>
                    <td className="col-wide" onClick={stopRowClick}>
                      <input
                        className="cell"
                        value={row.email}
                        placeholder="email"
                        onChange={(e) => updateCustomer(row.id, { email: e.target.value })}
                      />
                    </td>
                    <td className="col-money" onClick={stopRowClick}>
                      <MoneyInput
                        className="cell"
                        value={row.amountUnpaid}
                        aria-label="Số tiền chưa thanh toán"
                        title={formatVnd(row.amountUnpaid)}
                        onChange={(amount) => updateCustomer(row.id, { amountUnpaid: amount })}
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          <tfoot>
            <tr className="add-row">
              <td className="col-sticky col-stt">+</td>
              <td className="col-sticky col-name" colSpan={2}>
                <button type="button" className="add-row-btn" onClick={handleAdd}>
                  + Thêm khách
                </button>
              </td>
              <td colSpan={15} />
            </tr>
          </tfoot>
        </table>
      </div>

      <CustomerDetailDialog
        open={Boolean(dialogId)}
        customer={selected}
        onClose={() => setDialogId(null)}
        onUpdate={(patch) => {
          if (dialogId) updateCustomer(dialogId, patch);
        }}
        onDuplicate={() => {
          if (dialogId) duplicateCustomer(dialogId);
        }}
        onDelete={() => {
          if (dialogId) {
            deleteCustomer(dialogId);
            setSelectedId(null);
          }
        }}
      />
    </div>
  );
}
