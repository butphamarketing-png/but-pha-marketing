"use client";

import { useEffect, useState, type ReactNode } from "react";
import { CustomersProvider } from "./useCustomers";

export function CustomerApp({ children }: { children: ReactNode }) {
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [email, setEmail] = useState("butphamarketing@gmail.com");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    fetch("/api/admin/session", { cache: "no-store", credentials: "include" })
      .then((res) => res.json().catch(() => null))
      .then((data) => {
        if (!mounted) return;
        if (data?.authenticated) {
          setAuthenticated(true);
          if (typeof data.email === "string" && data.email) setEmail(data.email);
        }
      })
      .finally(() => {
        if (mounted) setChecking(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const login = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    const res = await fetch("/api/admin/login", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.authenticated) {
      setError(data?.error || "Tài khoản hoặc mật khẩu không đúng");
      return;
    }
    setAuthenticated(true);
  };

  const logout = async () => {
    await fetch("/api/admin/logout", { method: "POST", credentials: "include" }).catch(() => null);
    setAuthenticated(false);
    setPassword("");
  };

  if (checking) {
    return (
      <div className="qkh-root">
        <p className="muted">Đang kiểm tra đăng nhập…</p>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="qkh-root">
        <form className="qkh-login" onSubmit={(event) => void login(event)}>
          <h1>Quản lý khách hàng</h1>
          <p className="muted">Đăng nhập bằng tài khoản admin để xem và sửa khách hàng.</p>
          <label>
            Email
            <input value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
          </label>
          <label>
            Mật khẩu
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </label>
          {error && <p className="error">{error}</p>}
          <button type="submit" className="btn btn-violet">
            Đăng nhập
          </button>
        </form>
      </div>
    );
  }

  return (
    <CustomersProvider enabled={authenticated}>
      <div className="qkh-root">
        <div className="qkh-top">
          <div>
            <h1>Quản lý khách hàng</h1>
            <p>Bấm vào tên khách để xem và sửa đủ thông tin</p>
          </div>
          <button type="button" className="btn btn-ghost" onClick={() => void logout()}>
            Đăng xuất
          </button>
        </div>
        {children}
      </div>
    </CustomersProvider>
  );
}
