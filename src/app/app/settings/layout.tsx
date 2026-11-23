"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useVault } from "@/lib/vault/vault-context";
import { TellzaLogo } from "@/components/tellza-logo";
import {
  User,
  Shield,
  KeyRound,
  Download,
  ArrowLeft,
  Sparkles,
  Inbox,
} from "lucide-react";

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { activeSpace } = useVault();

  const tabs = [
    {
      name: "Profile",
      href: "/app/settings/profile",
      icon: User,
      description: "Display name & bio",
    },
    {
      name: "Privacy",
      href: "/app/settings/privacy",
      icon: Shield,
      description: "Controls & inbox pause",
    },
    {
      name: "Security",
      href: "/app/settings/security",
      icon: KeyRound,
      description: "Keys & revocations",
    },
    {
      name: "Backup & Export",
      href: "/app/settings/backup",
      icon: Download,
      description: "Encrypted .tellza vault file",
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Top Bar */}
      <header className="h-14 border-b border-border/60 bg-card/60 backdrop-blur-md px-4 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <Link
            href={activeSpace ? `/app/${activeSpace.spaceId}/inbox` : "/"}
            className="flex items-center gap-2 p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            title="Back to Inbox"
          >
            <TellzaLogo size={24} />
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm tracking-tight">Space Settings</span>
            {activeSpace && (
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                @{activeSpace.handle}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeSpace && (
            <Link
              href={`/app/${activeSpace.spaceId}/inbox`}
              className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground px-2.5 py-1.5 rounded-lg hover:bg-secondary transition-colors"
            >
              <Inbox className="w-4 h-4" />
              <span className="hidden sm:inline">Go to Inbox</span>
            </Link>
          )}
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 md:p-8 flex flex-col md:flex-row gap-6">
        {/* Navigation Sidebar */}
        <aside className="w-full md:w-60 shrink-0 space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground px-3 py-1 mb-2">
            Settings Menu
          </div>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all cursor-pointer text-sm ${
                  isActive
                    ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <div className="text-left">
                  <div className="leading-tight">{tab.name}</div>
                  <div className="text-[10px] opacity-70 leading-tight">
                    {tab.description}
                  </div>
                </div>
              </Link>
            );
          })}

          <div className="pt-6 mt-6 border-t border-border/40 px-3">
            <div className="p-3 rounded-xl bg-card border border-border/60 text-xs space-y-1.5">
              <div className="flex items-center gap-1 text-primary font-mono text-[10px] uppercase font-bold">
                <Sparkles className="w-3 h-3" />
                <span>Zero Trust</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Changes are cryptographically signed with your local Ed25519 key. No passwords or central accounts.
              </p>
            </div>
          </div>
        </aside>

        {/* Content Area */}
        <main className="flex-1 min-w-0 bg-card border border-border/70 rounded-2xl p-5 sm:p-7 shadow-xs">
          {children}
        </main>
      </div>
    </div>
  );
}
