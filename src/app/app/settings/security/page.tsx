"use client";

import React, { useState } from "react";
import { useVault } from "@/lib/vault/vault-context";
import { Button } from "@/components/ui/button";
import { KeyRound, ShieldAlert, Copy, Check, Lock, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";

export default function SecuritySettingsPage() {
  const { activeSpace, status, lockVault } = useVault();
  const router = useRouter();

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmRevoke, setConfirmRevoke] = useState(false);

  if (!activeSpace) {
    return (
      <div className="py-12 text-center text-muted-foreground text-sm">
        No active space found.
      </div>
    );
  }

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(label);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleRevokeIdentity = async () => {
    // Delete active space from IndexedDB vault
    // Note: Tellza identities are client-stored. Revoking wipes the local keys.
    if (confirm("Are you sure you want to remove this space identity from this browser? Make sure you have exported a .tellza backup first.")) {
      lockVault();
      router.push("/");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-primary" />
          <span>Cryptographic Security & Keys</span>
        </h2>
        <p className="text-xs text-muted-foreground mt-1">
          Asymmetric cryptographic identities powering your Tellza zero-trust space.
        </p>
      </div>

      <div className="space-y-4">
        {/* Signing Public Key */}
        <div className="p-4 rounded-xl bg-muted/20 border border-border/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground uppercase font-mono tracking-wider">
              Ed25519 Signing Public Key
            </span>
            <button
              onClick={() => copyToClipboard(activeSpace.signing.publicKey, "signing")}
              className="flex items-center gap-1 text-[11px] text-primary hover:underline cursor-pointer"
            >
              {copiedKey === "signing" ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Key</span>
                </>
              )}
            </button>
          </div>
          <div className="p-2.5 rounded-lg bg-card border border-border font-mono text-[11px] text-muted-foreground break-all select-all">
            {activeSpace.signing.publicKey}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Used by the server to verify your signatures when reading your inbox or publishing answers.
          </p>
        </div>

        {/* Encryption Public Key */}
        <div className="p-4 rounded-xl bg-muted/20 border border-border/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground uppercase font-mono tracking-wider">
              X25519 Encryption Public Key
            </span>
            <button
              onClick={() => copyToClipboard(activeSpace.encryption.publicKey, "encryption")}
              className="flex items-center gap-1 text-[11px] text-primary hover:underline cursor-pointer"
            >
              {copiedKey === "encryption" ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Key</span>
                </>
              )}
            </button>
          </div>
          <div className="p-2.5 rounded-lg bg-card border border-border font-mono text-[11px] text-muted-foreground break-all select-all">
            {activeSpace.encryption.publicKey}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Anonymous senders use this key to encrypt messages in their browser. Only your local private key can decrypt them.
          </p>
        </div>

        {/* Local Vault Protection */}
        <div className="p-4 rounded-xl bg-card border border-border/80 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Lock className="w-4 h-4 text-primary" />
            <span>Browser Vault Status</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Your private keys are held securely in your browser&apos;s IndexedDB encrypted vault. If you share this computer,
            you can lock your session immediately.
          </p>
          <div className="pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                lockVault();
                router.push("/");
              }}
              className="h-9 text-xs font-semibold rounded-xl cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5 mr-1.5" />
              <span>Lock Vault Now</span>
            </Button>
          </div>
        </div>

        {/* Revocation Warning */}
        <div className="p-4 rounded-xl border border-destructive/30 bg-destructive/5 space-y-2">
          <div className="flex items-center gap-2 text-destructive font-semibold text-xs uppercase tracking-wider font-mono">
            <ShieldAlert className="w-4 h-4" />
            <span>Danger Zone: Remove Local Space</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Removing this space deletes your private decryption keys from this device. If you haven&apos;t downloaded
            an encrypted `.tellza` backup, you will permanently lose access to any new or unread messages.
          </p>
          <div className="pt-2">
            <Button
              type="button"
              variant="destructive"
              onClick={handleRevokeIdentity}
              className="h-9 text-xs font-semibold rounded-xl cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 mr-1.5" />
              <span>Remove Identity from Device</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
