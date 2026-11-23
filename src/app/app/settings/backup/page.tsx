"use client";

import React, { useState } from "react";
import { useVault } from "@/lib/vault/vault-context";
import { Button } from "@/components/ui/button";
import { Download, Lock, CheckCircle2, AlertCircle, FileKey } from "lucide-react";

export default function BackupSettingsPage() {
  const { activeSpace, exportBackup } = useVault();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isExporting, setIsExporting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!activeSpace) {
    return (
      <div className="py-12 text-center text-muted-foreground text-sm">
        No active space found.
      </div>
    );
  }

  const handleExport = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (password.length < 8) {
      setError("Backup password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setIsExporting(true);
      const backupJson = await exportBackup(password);

      // Trigger file download in browser
      const blob = new Blob([backupJson], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `tellza-backup-${activeSpace.handle}-${new Date().toISOString().slice(0, 10)}.tellza`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setSuccess(true);
      setPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Download className="w-5 h-5 text-primary" />
          <span>Encrypted Backup & Recovery</span>
        </h2>
        <p className="text-xs text-muted-foreground mt-1">
          Export your cryptographic keys in a password-encrypted `.tellza` vault container.
        </p>
      </div>

      <div className="p-4 rounded-xl bg-card border border-border/80 flex items-start gap-3">
        <FileKey className="w-5 h-5 text-primary shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs">
          <div className="font-semibold text-foreground">Why do I need a backup?</div>
          <p className="text-muted-foreground leading-relaxed">
            Because Tellza never stores your private decryption keys on any server, if you clear your browser cookies,
            switch devices, or use private browsing, you will need this file and your chosen password to restore your inbox.
          </p>
        </div>
      </div>

      {success && (
        <div className="p-3.5 rounded-xl bg-[#D9FF3A]/10 border border-[#D9FF3A]/30 text-foreground text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
          <span>Backup exported successfully! Keep your `.tellza` file safe.</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleExport} className="space-y-4 max-w-md">
        <div>
          <label className="block text-xs font-semibold text-foreground mb-1.5 uppercase font-mono tracking-wider">
            Backup Encryption Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min. 8 characters"
              className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-input/40 border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            Protected with PBKDF2 key derivation (100,000 iterations) and AES-256-GCM.
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-foreground mb-1.5 uppercase font-mono tracking-wider">
            Confirm Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-input/40 border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>

        <div className="pt-2">
          <Button
            type="submit"
            disabled={isExporting}
            className="h-10 px-6 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
          >
            {isExporting ? (
              "Encrypting & Generating..."
            ) : (
              <>
                <Download className="w-3.5 h-3.5 mr-1.5" />
                <span>Download .tellza Backup File</span>
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
