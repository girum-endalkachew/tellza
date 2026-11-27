"use client";

import React from "react";
import { AdminProvider, useAdmin } from "@/components/admin/admin-context";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminLoginBarrier } from "@/components/admin/admin-login-barrier";
import { Loader2 } from "lucide-react";

function AdminLayoutContent({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAdmin();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
        <p className="text-xs text-muted-foreground font-mono">Authenticating Tellza Ops...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AdminLoginBarrier />;
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row antialiased">
      <AdminSidebar />
      <main className="flex-1 min-w-0 h-screen overflow-y-auto bg-gradient-to-b from-background via-background to-secondary/20">
        {children}
      </main>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminProvider>
      <AdminLayoutContent>{children}</AdminLayoutContent>
    </AdminProvider>
  );
}
