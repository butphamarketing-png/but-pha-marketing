"use client";

import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  createEmptyCustomer,
  daysUntilExpiry,
  resolveAmountUnpaid,
  syncCustomerContract,
  type CustomerRecord,
} from "@/lib/customer-records";
import { applyCustomerTypeRules } from "@/lib/customer-record-sanitize";
import { mergeSampleCustomers } from "@/lib/sample-customers";

export type SaveStatus = "saved" | "dirty" | "saving" | "error";

type CustomersStore = ReturnType<typeof useCustomersState>;

const CustomersContext = createContext<CustomersStore | null>(null);

export function CustomersProvider({
  enabled,
  children,
}: {
  enabled: boolean;
  children: ReactNode;
}) {
  const value = useCustomersState(enabled);
  return createElement(CustomersContext.Provider, { value }, children);
}

function useCustomersState(enabled: boolean) {
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [loadError, setLoadError] = useState("");
  const [ready, setReady] = useState(false);
  const skipSave = useRef(true);
  const customersRef = useRef(customers);
  customersRef.current = customers;

  const persist = useCallback(async (rows: CustomerRecord[]) => {
    setSaveStatus("saving");
    const res = await fetch("/api/customers", {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customers: rows }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) {
      setSaveStatus("error");
      setLoadError(data?.error || "Không lưu được danh sách khách hàng.");
      return false;
    }
    if (Array.isArray(data.customers)) {
      skipSave.current = true;
      setCustomers(data.customers);
    }
    setSaveStatus("saved");
    setLoadError("");
    return true;
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/customers", { cache: "no-store", credentials: "include" });
        const data = await res.json().catch(() => null);
        if (cancelled) return;
        if (!res.ok || !Array.isArray(data?.customers)) {
          setLoadError(data?.error || "Không tải được danh sách khách hàng.");
          setReady(true);
          return;
        }
        const merged = mergeSampleCustomers(data.customers);
        skipSave.current = true;
        setCustomers(merged);
        setReady(true);
        if (merged.length !== data.customers.length) {
          await persist(merged);
        }
      } catch {
        if (!cancelled) {
          setLoadError("Không kết nối được máy chủ.");
          setReady(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enabled, persist]);

  useEffect(() => {
    if (!ready || !enabled) return;
    if (skipSave.current) {
      skipSave.current = false;
      return;
    }
    setSaveStatus("dirty");
    const timer = window.setTimeout(() => {
      void persist(customersRef.current);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [customers, enabled, persist, ready]);

  const saveNow = useCallback(() => {
    void persist(customersRef.current);
  }, [persist]);

  const addCustomer = useCallback(() => {
    const row = createEmptyCustomer(customersRef.current.length);
    const next = [...customersRef.current, row];
    customersRef.current = next;
    setCustomers(next);
    void persist(next);
    return row;
  }, [persist]);

  const updateCustomer = useCallback((id: string, patch: Partial<CustomerRecord>) => {
    setCustomers((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        let next: CustomerRecord = {
          ...row,
          ...patch,
          updatedAt: new Date().toISOString(),
        };
        if (
          patch.platform !== undefined ||
          patch.service !== undefined ||
          patch.contractBase !== undefined ||
          patch.contractCode !== undefined
        ) {
          const synced = syncCustomerContract(next);
          next = { ...next, ...synced };
        }
        if (
          patch.subscriptionPackage !== undefined ||
          patch.platform !== undefined ||
          patch.service !== undefined
        ) {
          if (patch.amountUnpaid === undefined && patch.amountPaid === undefined) {
            const unpaid = resolveAmountUnpaid(
              next.platform,
              next.service,
              next.subscriptionPackage,
              next.amountPaid,
            );
            if (unpaid !== null) next.amountUnpaid = unpaid;
          }
        }
        return applyCustomerTypeRules(next);
      }),
    );
  }, []);

  const deleteCustomer = useCallback((id: string) => {
    const next = customersRef.current.filter((row) => row.id !== id);
    customersRef.current = next;
    setCustomers(next);
    void persist(next);
  }, [persist]);

  const duplicateCustomer = useCallback((id: string) => {
    const source = customersRef.current.find((row) => row.id === id);
    if (!source) return null;
    const now = new Date().toISOString();
    const copy: CustomerRecord = {
      ...source,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      fullName: source.fullName ? `${source.fullName} (copy)` : source.fullName,
      createdAt: now,
      updatedAt: now,
    };
    const next = [copy, ...customersRef.current];
    customersRef.current = next;
    setCustomers(next);
    void persist(next);
    return copy;
  }, [persist]);

  const dueReminders = useMemo(() => {
    return customers.filter((row) => {
      if (!row.renewalReminderEnabled || !row.expiresAt) return false;
      const days = daysUntilExpiry(row.expiresAt);
      return days !== null && days >= 0 && days <= 3;
    });
  }, [customers]);

  return {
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
  };
}

export function useCustomers(_enabled = true) {
  const store = useContext(CustomersContext);
  if (!store) {
    throw new Error("useCustomers must be used within CustomersProvider");
  }
  return store;
}
