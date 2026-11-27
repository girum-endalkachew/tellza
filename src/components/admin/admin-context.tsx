"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { ADMIN_API_PATH } from "@/lib/admin/constants";

interface AdminContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  pendingReportsCount: number;
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (v: boolean) => void;
  login: (key: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshStats: () => Promise<void>;
}

const AdminContext = createContext<AdminContextType | null>(null);

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [pendingReportsCount, setPendingReportsCount] = useState<number>(0);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);

  // Load saved sidebar state
  useEffect(() => {
    try {
      const saved = localStorage.getItem("tellza_admin_sidebar_collapsed");
      if (saved) setSidebarCollapsed(saved === "true");
    } catch {}
  }, []);

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("tellza_admin_sidebar_collapsed", String(next));
      } catch {}
      return next;
    });
  };

  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch(`${ADMIN_API_PATH}/auth`);
      const data = await res.json();
      setIsAuthenticated(Boolean(data.authenticated));
      if (data.authenticated) {
        // Fetch pending reports badge count
        const statsRes = await fetch(`${ADMIN_API_PATH}/stats`);
        if (statsRes.ok) {
          const statsData = await statsRes.json();
          setPendingReportsCount(statsData.metrics?.pendingReports || 0);
        }
      }
    } catch {
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const login = async (key: string) => {
    try {
      const res = await fetch(`${ADMIN_API_PATH}/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
      const data = await res.json();
      if (res.ok) {
        setIsAuthenticated(true);
        await checkAuth();
        return { success: true };
      }
      return { success: false, error: data.error || "Authentication failed" };
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Network error",
      };
    }
  };

  const logout = async () => {
    try {
      await fetch(`${ADMIN_API_PATH}/auth`, { method: "DELETE" });
    } finally {
      setIsAuthenticated(false);
    }
  };

  const refreshStats = async () => {
    try {
      const statsRes = await fetch(`${ADMIN_API_PATH}/stats`);
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setPendingReportsCount(statsData.metrics?.pendingReports || 0);
      }
    } catch {}
  };

  return (
    <AdminContext.Provider
      value={{
        isAuthenticated,
        isLoading,
        pendingReportsCount,
        sidebarCollapsed,
        toggleSidebar,
        setSidebarCollapsed,
        login,
        logout,
        refreshStats,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) {
    throw new Error("useAdmin must be used within an AdminProvider");
  }
  return ctx;
}
