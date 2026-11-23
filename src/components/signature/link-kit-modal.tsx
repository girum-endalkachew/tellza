"use client";

import React, { useState } from "react";
import { Copy, Check, Share2, X, Download, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";

interface LinkKitModalProps {
  handle: string;
  displayName: string;
  isOpen: boolean;
  onClose: () => void;
}

export function LinkKitModal({ handle, displayName, isOpen, onClose }: LinkKitModalProps) {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<"link" | "qr" | "story">("link");

  if (!isOpen) return null;

  const origin = typeof window !== "undefined" ? window.location.origin : "https://tellza.vercel.app";
  const publicUrl = `${origin}/u/${handle}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Send ${displayName} an anonymous message on Tellza`,
          text: `Say it. Stay unknown. Send me an honest, anonymous message:`,
          url: publicUrl,
        });
      } catch {
        // User cancelled share
      }
    } else {
      handleCopy();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl max-w-md w-full p-6 shadow-xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-border/50 pb-3">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-md bg-[#2563EB] flex items-center justify-center">
              <span className="w-2 h-2 rounded-full bg-[#38BDF8]" />
            </div>
            <span className="font-bold text-sm text-foreground">Tellza Link Kit</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-muted-foreground hover:text-foreground cursor-pointer rounded-md hover:bg-secondary"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex rounded-lg bg-secondary/50 p-1 text-xs font-medium">
          <button
            onClick={() => setActiveTab("link")}
            className={`flex-1 py-1.5 rounded-md transition-colors cursor-pointer text-center ${
              activeTab === "link" ? "bg-background text-foreground shadow-xs font-semibold" : "text-muted-foreground"
            }`}
          >
            Share Link
          </button>
          <button
            onClick={() => setActiveTab("qr")}
            className={`flex-1 py-1.5 rounded-md transition-colors cursor-pointer text-center ${
              activeTab === "qr" ? "bg-background text-foreground shadow-xs font-semibold" : "text-muted-foreground"
            }`}
          >
            QR Code
          </button>
          <button
            onClick={() => setActiveTab("story")}
            className={`flex-1 py-1.5 rounded-md transition-colors cursor-pointer text-center ${
              activeTab === "story" ? "bg-background text-foreground shadow-xs font-semibold" : "text-muted-foreground"
            }`}
          >
            Story Card
          </button>
        </div>

        {/* Tab 1: Link & Native Share */}
        {activeTab === "link" && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-mono text-muted-foreground uppercase tracking-wider block">
                Your Public Link
              </label>
              <div className="flex items-center rounded-xl border border-border bg-input/40 overflow-hidden p-1.5 pl-3">
                <span className="text-xs font-mono text-foreground truncate flex-1">
                  {publicUrl}
                </span>
                <Button
                  onClick={handleCopy}
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs font-medium rounded-lg ml-2 border-border/80 text-foreground cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500 mr-1" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 mr-1" />
                      <span>Copy</span>
                    </>
                  )}
                </Button>
              </div>
            </div>

            <Button
              onClick={handleNativeShare}
              className="w-full h-11 text-xs font-medium rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              <Share2 className="w-4 h-4" />
              <span>Share to Socials or Messaging</span>
            </Button>
          </div>
        )}

        {/* Tab 2: QR Code */}
        {activeTab === "qr" && (
          <div className="space-y-4 text-center py-2">
            <div className="w-48 h-48 mx-auto bg-white p-4 rounded-xl border border-border flex flex-col items-center justify-center shadow-xs">
              {/* Clean Google Charts / SVG QR endpoint */}
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
                  publicUrl
                )}&color=060812&bgcolor=FFFFFF`}
                alt="Scan Tellza Link"
                className="w-full h-full object-contain"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Scan to send an anonymous message to <strong className="text-foreground">@{handle}</strong>
            </p>
          </div>
        )}

        {/* Tab 3: Story Card Preview */}
        {activeTab === "story" && (
          <div className="space-y-3">
            <div className="aspect-[9/14] max-h-64 mx-auto rounded-xl bg-card border border-border p-5 flex flex-col justify-between text-center shadow-md text-foreground select-none relative overflow-hidden surface-card">
              <div className="flex items-center justify-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#38BDF8]" />
                <span className="font-mono text-xs font-bold tracking-wider">TELLZA</span>
              </div>

              <div className="space-y-1">
                <p className="text-sm font-extrabold text-foreground">Say it. Stay unknown.</p>
                <p className="text-xs text-muted-foreground">
                  Send an honest, anonymous message to <span className="text-primary font-semibold">@{handle}</span>
                </p>
              </div>

              <div className="py-2 px-3 rounded-lg bg-muted/50 border border-border text-[11px] font-mono text-primary truncate">
                tellza.me/u/{handle}
              </div>
            </div>
            <Button
              onClick={handleCopy}
              variant="outline"
              className="w-full text-xs h-9 rounded-xl border-border/80 text-foreground cursor-pointer"
            >
              Copy Story Link
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
