"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { CustomerRecord } from "@/lib/customer-records";
import { daysUntilExpiry } from "@/lib/customer-records";
import {
  customerSearchText,
  expiryTone,
  formatCustomerDate,
  getCustomerListName,
} from "@/lib/customer-ui";
import { useCustomers } from "./useCustomers";

type LifecycleFilter = "all" | "unverified" | "active" | "expired";

const FILTERS: { key: LifecycleFilter; label: string; hint: string }[] = [
  { key: "all", label: "Tất cả", hint: "Toàn bộ khách" },
  { key: "unverified", label: "Chưa xác thật", hint: "Thiếu tên và SĐT" },
  { key: "active", label: "Đang hoạt động", hint: "Còn hạn / đang chạy" },
  { key: "expired", label: "Đã hết hạn", hint: "Quá hạn hoặc đã ngừng" },
];

function lifecycleOf(row: CustomerRecord): Exclude<LifecycleFilter, "all"> {
  if (!row.fullName.trim() && !row.phone.trim()) return "unverified";
  const days = daysUntilExpiry(row.expiresAt);
  if (days !== null && days < 0) return "expired";
  if (row.customerStatus === "stopped") return "expired";
  return "active";
}

function customerHref(id: string) {
  return `/quanlykhachhang/${encodeURIComponent(id)}`;
}

export function CustomerManagement() {
  const router = useRouter();
  const { customers, saveStatus, loadError, ready, saveNow, addCustomer, dueReminders } =
    useCustomers();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<LifecycleFilter>("all");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const highlight = params.get("highlight");
    if (!highlight) return;
    router.replace(customerHref(highlight));
  }, [router]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const typing =
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        (e.target as HTMLElement)?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveNow();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "n" && !typing) {
        e.preventDefault();
        const row = addCustomer();
        router.push(customerHref(row.id));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [addCustomer, router, saveNow]);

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
    router.push(customerHref(id));
  };

  const handleAdd = () => {
    const row = addCustomer();
    router.push(customerHref(row.id));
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
          <button type="button" className="btn btn-violet" onClick={handleAdd}>
            + Thêm khách
          </button>
        </div>
      </div>

      <div className="table-wrap">
        <table className="kh-table kh-table-list">
          <thead>
            <tr>
              <th className="col-stt">#</th>
              <th>Tên khách hàng</th>
              <th>Ngày đăng ký</th>
              <th>Ngày gia hạn</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={4} className="empty">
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
                const name = getCustomerListName(row);

                return (
                  <tr
                    key={row.id}
                    id={`customer-row-${row.id}`}
                    className={`kh-list-row ${urgent && row.renewalReminderEnabled ? "urgent" : ""}`}
                    tabIndex={0}
                    role="link"
                    aria-label={`Mở thông tin ${name}`}
                    onClick={() => openDetail(row.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        openDetail(row.id);
                      }
                    }}
                  >
                    <td className="col-stt">{index + 1}</td>
                    <td className="kh-list-name">{name}</td>
                    <td className="kh-list-date" data-label="Ngày đăng ký">
                      {formatCustomerDate(row.registeredAt)}
                    </td>
                    <td
                      className={`kh-list-date tone-${tone}`}
                      data-label="Ngày gia hạn"
                      title={
                        days === null
                          ? "Không có ngày gia hạn"
                          : days < 0
                            ? `Quá ${Math.abs(days)} ngày`
                            : `Còn ${days} ngày`
                      }
                    >
                      {formatCustomerDate(row.expiresAt)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
