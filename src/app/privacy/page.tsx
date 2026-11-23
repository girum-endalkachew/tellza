import React from "react";
import Link from "next/link";
import { TellzaLogo } from "@/components/tellza-logo";
import { ArrowLeft, Shield, Lock, EyeOff, ServerOff, Key } from "lucide-react";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="h-14 border-b border-border/60 bg-card/60 backdrop-blur-md px-4 flex items-center justify-between sticky top-0 z-20">
        <Link
          href="/"
          className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <TellzaLogo size={22} />
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Tellza</span>
        </Link>
        <span className="font-semibold text-xs tracking-tight text-primary flex items-center gap-1.5 uppercase font-mono">
          <Shield className="w-3.5 h-3.5" />
          <span>Zero-Knowledge Privacy Policy</span>
        </span>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto p-4 sm:p-6 md:p-10 space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground font-mono">
            Privacy Policy
          </h1>
          <p className="text-xs text-muted-foreground mt-2 font-mono">
            Effective Date: November 2026 | Built for absolute mathematical anonymity.
          </p>
        </div>

        {/* Core Principles */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-card border border-border space-y-2">
            <Lock className="w-5 h-5 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Zero Plaintext</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Every message is encrypted client-side using X25519 and AES-256-GCM. We cannot read your messages.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-card border border-border space-y-2">
            <EyeOff className="w-5 h-5 text-sky-400" />
            <h3 className="text-sm font-semibold text-foreground">Zero Accounts</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              No email addresses, phone numbers, Google OAuth, or passwords are ever requested or stored.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-card border border-border space-y-2">
            <ServerOff className="w-5 h-5 text-blue-400" />
            <h3 className="text-sm font-semibold text-foreground">Zero Trackers</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              No marketing cookies, Google Analytics, Facebook pixels, or IP address logging databases.
            </p>
          </div>
        </div>

        {/* Sections */}
        <section className="space-y-4 text-xs sm:text-sm text-muted-foreground leading-relaxed">
          <h2 className="text-lg font-bold text-foreground tracking-tight flex items-center gap-2">
            <Key className="w-4 h-4 text-primary" />
            <span>1. Cryptographic Architecture</span>
          </h2>
          <p>
            When you create a space on Tellza, your browser generates an Ed25519 signing keypair and an X25519 encryption keypair.
            Only the public keys are transmitted to our servers. The private keys remain stored exclusively in your browser&apos;s
            local IndexedDB storage.
          </p>
          <p>
            When an anonymous sender posts a message to your space, encryption takes place entirely within their browser before any byte
            leaves their device. The ciphertext, initialization vector (IV), authentication tag, and ephemeral public key are stored
            in our database. Without your private key, neither Tellza nor any third party can decrypt the contents.
          </p>

          <h2 className="text-lg font-bold text-foreground tracking-tight pt-4">
            2. Ephemeral Reply Channels
          </h2>
          <p>
            If a sender requests a reply, an ephemeral conversation keypair is generated in their browser. The space owner may send an
            encrypted response that only the sender can decrypt using their locally generated return key. Neither party&apos;s identity
            is revealed.
          </p>

          <h2 className="text-lg font-bold text-foreground tracking-tight pt-4">
            3. IP Address & Infrastructure Reality
          </h2>
          <p>
            Like all web traffic on the Internet, TCP/IP packets transmit an IP address to cloud load balancers to route responses.
            Tellza explicitly does not log or persist IP addresses in application databases, does not associate IPs with messages or spaces,
            and does not sell or share telemetry.
          </p>

          <h2 className="text-lg font-bold text-foreground tracking-tight pt-4">
            4. User-Published Q&A Cards
          </h2>
          <p>
            When you choose to publish an answer to a question, that specific answer card is intentionally made public. You have full
            control over redacting or editing the question excerpt before publishing.
          </p>
        </section>
      </main>
    </div>
  );
}
