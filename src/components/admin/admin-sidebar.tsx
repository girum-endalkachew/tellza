"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAdmin } from "./admin-context";
import { motion, AnimatePresence } from "motion/react";
import { TellzaLogo } from "@/components/tellza-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { ADMIN_ROUTE_PATH } from "@/lib/admin/constants";
import {
  LayoutDashboard,
  Users,
  ShieldAlert,
  MessageSquareQuote,
  Sliders,
  History,
  ChevronLeft,
  ChevronRight,
  LogOut,
  ExternalLink,
  Shield,
  Activity,
  Menu,
  X,
  Sparkles,
  BarChart3,
  Radio,
  Layers,
  HeartPulse,
  Award,
} from "lucide-react";

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?: "reports";
  description: string;
}

const NAV_ITEMS: { category: string; items: NavItem[] }[] = [
  {
    category: "INTELLIGENCE & GROWTH",
    items: [
      {
        name: "Overview",
        href: ADMIN_ROUTE_PATH,
        icon: LayoutDashboard,
        description: "Command center & summary",
      },
      {
        name: "Live Traffic & Analytics",
        href: `${ADMIN_ROUTE_PATH}/analytics`,
        icon: BarChart3,
        description: "Bio referrals & client devices",
      },
      {
        name: "Users & Spaces",
        href: `${ADMIN_ROUTE_PATH}/spaces`,
        icon: Users,
        description: "Registered handles & inboxes",
      },
      {
        name: "Creator Badges",
        href: `${ADMIN_ROUTE_PATH}/verification`,
        icon: Award,
        description: "Identity verification & badges",
      },
    ],
  },
  {
    category: "ENGAGEMENT & DROPS",
    items: [
      {
        name: "Story Drops & AMAs",
        href: `${ADMIN_ROUTE_PATH}/drops`,
        icon: Layers,
        description: "Live prompts & polls monitor",
      },
      {
        name: "Public Q&A",
        href: `${ADMIN_ROUTE_PATH}/answers`,
        icon: MessageSquareQuote,
        description: "Answer cards moderation",
      },
      {
        name: "Global Broadcasts",
        href: `${ADMIN_ROUTE_PATH}/broadcasts`,
        icon: Radio,
        description: "Site-wide announcement banners",
      },
    ],
  },
  {
    category: "SAFETY & INFRASTRUCTURE",
    items: [
      {
        name: "Abuse Reports",
        href: `${ADMIN_ROUTE_PATH}/reports`,
        icon: ShieldAlert,
        badgeKey: "reports",
        description: "Triage & decrypted evidence",
      },
      {
        name: "Anti-Spam & Firewall",
        href: `${ADMIN_ROUTE_PATH}/security`,
        icon: Sliders,
        description: "IP blocks & rate limits",
      },
      {
        name: "System Health",
        href: `${ADMIN_ROUTE_PATH}/health`,
        icon: HeartPulse,
        description: "DB pooler, Redis & latency",
      },
      {
        name: "Audit Trail",
        href: `${ADMIN_ROUTE_PATH}/audit`,
        icon: History,
        description: "Forensic action history",
      },
    ],
  },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const { sidebarCollapsed, toggleSidebar, pendingReportsCount, logout } = useAdmin();
  const [mobileOpen, setMobileOpen] = useState(false);

  const renderNavLinks = (isMobile = false) => {
    return (
      <div className="space-y-6 flex-1 py-4">
        {NAV_ITEMS.map((section, sIdx) => (
          <div key={sIdx} className="space-y-1.5">
            {(!sidebarCollapsed || isMobile) && (
              <p className="px-3 text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                {section.category}
              </p>
            )}

            <div className="space-y-1">
              {section.items.map((item) => {
                const isActive =
                  item.href === ADMIN_ROUTE_PATH
                    ? pathname === ADMIN_ROUTE_PATH
                    : pathname.startsWith(item.href);
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => isMobile && setMobileOpen(false)}
                    className={`relative group flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                      isActive
                        ? "text-primary font-semibold"
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
                    } ${sidebarCollapsed && !isMobile ? "justify-center px-0" : ""}`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId={isMobile ? "mobileActivePill" : "sidebarActivePill"}
                        className="absolute inset-0 bg-primary/10 border border-primary/25 rounded-xl z-0"
                        transition={{ type: "spring", stiffness: 350, damping: 30 }}
                      />
                    )}

                    <div className="relative z-10 flex items-center justify-center">
                      <Icon
                        className={`w-4 h-4 transition-transform group-hover:scale-110 ${
                          isActive ? "text-primary drop-shadow-[0_0_8px_rgba(37,99,235,0.4)]" : ""
                        }`}
                      />
                    </div>

                    {(!sidebarCollapsed || isMobile) && (
                      <div className="relative z-10 flex items-center justify-between flex-1 min-w-0">
                        <span className="truncate">{item.name}</span>
                        {item.badgeKey === "reports" && pendingReportsCount > 0 && (
                          <motion.span
                            initial={{ scale: 0.8 }}
                            animate={{ scale: 1 }}
                            className="ml-auto px-2 py-0.5 text-[10px] font-bold rounded-full bg-rose-500/15 text-rose-500 border border-rose-500/30"
                          >
                            {pendingReportsCount}
                          </motion.span>
                        )}
                      </div>
                    )}

                    {/* Tooltip on collapsed desktop sidebar */}
                    {sidebarCollapsed && !isMobile && (
                      <div className="absolute left-full ml-3 px-2.5 py-1 bg-popover text-popover-foreground text-xs font-medium rounded-lg shadow-xl border border-border/80 opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap">
                        {item.name}
                        {item.badgeKey === "reports" && pendingReportsCount > 0 && (
                          <span className="ml-1.5 text-rose-500 font-bold">
                            ({pendingReportsCount})
                          </span>
                        )}
                      </div>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <>
      {/* Mobile Top Header */}
      <header className="lg:hidden h-14 border-b border-border/60 bg-card/80 backdrop-blur-md px-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <TellzaLogo size={32} showText textClassName="text-base font-bold" />
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
            OPS
          </span>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-lg bg-secondary/60 text-foreground"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-background/80 backdrop-blur-md lg:hidden flex"
          >
            <motion.div
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", damping: 25, stiffness: 250 }}
              className="w-72 bg-card border-r border-border h-full flex flex-col p-4"
            >
              <div className="flex items-center justify-between pb-4 border-b border-border/50">
                <div className="flex items-center gap-2">
                  <TellzaLogo size={32} showText textClassName="text-base font-bold" />
                  <span className="text-xs font-bold text-primary">ADMIN</span>
                </div>
                <button
                  onClick={() => setMobileOpen(false)}
                  className="p-1 rounded-md text-muted-foreground hover:text-foreground"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {renderNavLinks(true)}

              <div className="pt-4 border-t border-border/50 space-y-2">
                <Link
                  href="/"
                  target="_blank"
                  className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground p-2 rounded-lg hover:bg-secondary/50"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>View Public Platform</span>
                </Link>
                <button
                  onClick={() => logout()}
                  className="w-full flex items-center gap-2 text-xs text-rose-500 hover:text-rose-600 p-2 rounded-lg hover:bg-rose-500/10"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Exit Session</span>
                </button>
              </div>
            </motion.div>
            <div className="flex-1" onClick={() => setMobileOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop Floating / Docked Sidebar */}
      <motion.aside
        animate={{ width: sidebarCollapsed ? 76 : 260 }}
        transition={{ type: "spring", stiffness: 350, damping: 30 }}
        className="hidden lg:flex flex-col h-screen sticky top-0 bg-card/65 backdrop-blur-2xl border-r border-border/70 select-none z-20 shrink-0"
      >
        {/* Brand Header */}
        <div className="h-16 border-b border-border/50 px-4 flex items-center justify-between overflow-hidden">
          <Link href={ADMIN_ROUTE_PATH} className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-primary/20 via-primary/10 to-accent/20 border border-primary/25 flex items-center justify-center shrink-0 shadow-sm shadow-primary/10">
              <Shield className="w-4 h-4 text-primary" />
            </div>
            {!sidebarCollapsed && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="flex flex-col min-w-0"
              >
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-sm text-foreground tracking-tight">Tellza</span>
                  <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded-md bg-primary/15 text-primary border border-primary/20">
                    OPS
                  </span>
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[10px] text-muted-foreground font-mono">Operations Console</span>
                </div>
              </motion.div>
            )}
          </Link>
        </div>

        {/* Scrollable Navigation Body */}
        <div className="flex-1 overflow-y-auto px-3 py-2 scrollbar-none">
          {renderNavLinks(false)}
        </div>

        {/* Footer Area: User Card, Public Link, Collapse Button */}
        <div className="border-t border-border/50 p-3 space-y-2">
          {/* Quick External Link */}
          <Link
            href="/"
            target="_blank"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-muted-foreground hover:text-foreground hover:bg-secondary/40 transition-colors ${
              sidebarCollapsed ? "justify-center px-0" : ""
            }`}
            title="Open Tellza Live App"
          >
            <ExternalLink className="w-4 h-4 shrink-0 text-muted-foreground" />
            {!sidebarCollapsed && <span className="truncate">Public App</span>}
          </Link>

          {/* Theme & Collapse controls row */}
          <div
            className={`flex items-center gap-2 px-1 ${
              sidebarCollapsed ? "flex-col justify-center" : "justify-between"
            }`}
          >
            <ThemeToggle />

            <button
              onClick={toggleSidebar}
              className="p-2 rounded-xl hover:bg-secondary/60 text-muted-foreground hover:text-foreground transition-all"
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {sidebarCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Moderator Profile & Logout Pill */}
          <div
            className={`pt-2 flex items-center gap-2 rounded-xl bg-secondary/30 border border-border/40 p-2 ${
              sidebarCollapsed ? "flex-col justify-center p-1.5" : "justify-between"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 text-primary text-[10px] font-bold">
                OP
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground truncate">Superadmin</p>
                  <p className="text-[10px] text-muted-foreground font-mono">Secured Session</p>
                </div>
              )}
            </div>

            <button
              onClick={() => logout()}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
              title="Logout from Admin"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </motion.aside>
    </>
  );
}
