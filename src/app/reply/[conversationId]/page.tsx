"use client";

import React, { useEffect, useState, use, Suspense } from "react";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { TellzaLogo } from "@/components/tellza-logo";
import { decryptWithSpace } from "@/lib/crypto/encryption";
import type { EncryptedEnvelope } from "@/lib/crypto/types";
import {
  MessageSquare,
  ShieldCheck,
  AlertCircle,
  KeyRound,
  CheckCircle2,
  Clock,
  ArrowRight,
} from "lucide-react";

function ReplyContent({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  const resolvedParams = use(params);
  const conversationId = resolvedParams.conversationId;

  const [loading, setLoading] = useState(true);
  const [returnKey, setReturnKey] = useState("");
  const [senderPrivateKey, setSenderPrivateKey] = useState("");

  const [replyStatus, setReplyStatus] = useState<"pending" | "replied" | "error" | null>(null);
  const [decryptedReply, setDecryptedReply] = useState<string | null>(null);
  const [repliedAt, setRepliedAt] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    // 1. Check URL query params for key
    const urlParams = new URLSearchParams(window.location.search);
    const keyFromUrl = urlParams.get("key");

    // 2. Check localStorage for saved sender conversation credentials
    const localData = localStorage.getItem(`tellza_reply_${conversationId}`);
    let credToUse = keyFromUrl || "";
    let privKeyToUse = "";

    if (localData) {
      try {
        const parsed = JSON.parse(localData);
        if (!credToUse && parsed.returnCredential) credToUse = parsed.returnCredential;
        if (parsed.senderEncryptionPrivateKey) privKeyToUse = parsed.senderEncryptionPrivateKey;
      } catch (e) {
        console.error("Local data parse error:", e);
      }
    }

    if (credToUse) setReturnKey(credToUse);
    if (privKeyToUse) setSenderPrivateKey(privKeyToUse);

    if (credToUse && privKeyToUse) {
      fetchReply(credToUse, privKeyToUse);
    } else {
      setLoading(false);
    }
  }, [conversationId]);

  const fetchReply = async (credential: string, privKey: string) => {
    try {
      setLoading(true);
      setErrorMessage(null);

      const res = await fetch(`/api/reply/${conversationId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ returnCredential: credential.trim() }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to retrieve response");
      }

      const data = await res.json();

      if (data.status === "pending") {
        setReplyStatus("pending");
      } else if (data.status === "replied") {
        setReplyStatus("replied");
        setRepliedAt(data.repliedAt);

        // Decrypt reply client-side using sender's ephemeral private key
        try {
          const env = data.envelope as EncryptedEnvelope;
          const envelopeWithContext: EncryptedEnvelope = {
            version: env.version || 1,
            ephemeralPublicKey: env.ephemeralPublicKey,
            iv: env.iv,
            ciphertext: env.ciphertext,
            tag: env.tag,
            context: env.context || conversationId || "",
          };

          let text: string;
          try {
            text = decryptWithSpace(privKey.trim(), envelopeWithContext);
          } catch {
            text = decryptWithSpace(privKey.trim(), { ...envelopeWithContext, context: "" });
          }
          setDecryptedReply(text);
        } catch {
          setErrorMessage(
            "The reply was retrieved, but could not be decrypted with your local key."
          );
        }
      }
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to load reply");
      setReplyStatus("error");
    } finally {
      setLoading(false);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnKey.trim() || !senderPrivateKey.trim()) {
      setErrorMessage("Please enter both your return credential and private decryption key.");
      return;
    }
    fetchReply(returnKey.trim(), senderPrivateKey.trim());
  };

  return (
    <div className="min-h-screen flex flex-col justify-between p-4 sm:p-6 md:p-8 max-w-xl mx-auto w-full">
      {/* Header */}
      <header className="flex items-center justify-between py-2 border-b border-border/40 mb-8">
        <Link href="/" className="flex items-center gap-2">
          <TellzaLogo size={42} showText textClassName="text-2xl font-bold tracking-tight" />
        </Link>
        <ThemeToggle />
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col justify-center py-4">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <div className="w-7 h-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <span className="text-xs font-mono text-muted-foreground">
              Retrieving private response...
            </span>
          </div>
        ) : replyStatus === "replied" && decryptedReply ? (
          /* Decrypted Response Card */
          <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-border/40 pb-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-500">
                <CheckCircle2 className="w-4 h-4" />
                <span>Response Received</span>
              </div>
              {repliedAt && (
                <span className="text-[11px] font-mono text-muted-foreground">
                  {new Date(repliedAt).toLocaleDateString(undefined, {
                    dateStyle: "medium",
                  })}
                </span>
              )}
            </div>

            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider block">
                Private Decrypted Answer:
              </span>
              <p className="text-base sm:text-lg font-sans text-foreground whitespace-pre-wrap leading-relaxed py-2">
                {decryptedReply}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-secondary/40 border border-border/60 text-xs text-muted-foreground flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
              <span>
                Encrypted with your device’s temporary key and signed by the verified space owner.
              </span>
            </div>

            <div className="pt-2 text-center">
              <Link href="/">
                <Button className="w-full text-xs font-medium h-10 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90">
                  Return to Tellza Home
                </Button>
              </Link>
            </div>
          </div>
        ) : replyStatus === "pending" ? (
          /* Response Pending Card */
          <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-sm text-center space-y-5">
            <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary mx-auto flex items-center justify-center">
              <Clock className="w-6 h-6 animate-pulse" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                Awaiting Owner's Reply
              </h2>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
                Your anonymous message was received, but the owner has not replied yet. Bookmark this
                page to check back later!
              </p>
            </div>

            <div className="p-3 rounded-xl bg-secondary/30 border border-border text-xs text-muted-foreground text-left flex items-start gap-2">
              <KeyRound className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <p className="text-[11px] leading-relaxed">
                Your private decryption key is saved in this browser. If you switch devices, you will
                need your secret key to decrypt the reply.
              </p>
            </div>

            <Button
              onClick={() => fetchReply(returnKey, senderPrivateKey)}
              className="text-xs font-medium h-9 rounded-xl bg-primary text-primary-foreground"
            >
              Refresh Status
            </Button>
          </div>
        ) : (
          /* Manual Key Entry if accessed on a different browser */
          <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
            <div className="space-y-1 text-center">
              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                Retrieve Private Response
              </h2>
              <p className="text-xs text-muted-foreground">
                Enter your secret conversation credentials to decrypt your response.
              </p>
            </div>

            {errorMessage && (
              <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-foreground uppercase tracking-wider">
                  Return Credential
                </label>
                <input
                  type="text"
                  required
                  placeholder="Paste return key token"
                  value={returnKey}
                  onChange={(e) => setReturnKey(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-input/40 border border-border text-foreground font-mono text-xs focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-foreground uppercase tracking-wider">
                  Private Decryption Key
                </label>
                <input
                  type="password"
                  required
                  placeholder="Paste your 64-character private key"
                  value={senderPrivateKey}
                  onChange={(e) => setSenderPrivateKey(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-input/40 border border-border text-foreground font-mono text-xs focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>

              <Button
                type="submit"
                className="w-full h-10 text-xs font-medium rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
              >
                Decrypt Response
              </Button>
            </form>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="py-4 text-center border-t border-border/30 mt-8">
        <p className="text-xs text-muted-foreground font-mono">
          Tellza · Say it. Stay unknown.
        </p>
      </footer>
    </div>
  );
}

export default function ReplyPage(props: {
  params: Promise<{ conversationId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center p-4">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <ReplyContent {...props} />
    </Suspense>
  );
}
