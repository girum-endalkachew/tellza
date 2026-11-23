import React from "react";
import Link from "next/link";
import { TellzaLogo } from "@/components/tellza-logo";
import { ArrowLeft, FileText, CheckCircle, AlertTriangle } from "lucide-react";

export default function TermsOfServicePage() {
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
          <FileText className="w-3.5 h-3.5" />
          <span>Terms of Service</span>
        </span>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto p-4 sm:p-6 md:p-10 space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground font-mono">
            Terms of Service
          </h1>
          <p className="text-xs text-muted-foreground mt-2 font-mono">
            Last Updated: November 2026 | Mutual rights and protocol commitments.
          </p>
        </div>

        <section className="space-y-4 text-xs sm:text-sm text-muted-foreground leading-relaxed">
          <h2 className="text-lg font-bold text-foreground tracking-tight flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-primary" />
            <span>1. Zero-Account Protocol Operation</span>
          </h2>
          <p>
            Tellza is provided as an open cryptographic messaging protocol and web application. By creating a space or sending
            a message, you understand that Tellza does not maintain custodial accounts or recovery mechanisms. You are solely
            responsible for saving your encrypted `.tellza` backup file and remembering your local passphrase.
          </p>

          <h2 className="text-lg font-bold text-foreground tracking-tight flex items-center gap-2 pt-4">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <span>2. Prohibited Conduct</span>
          </h2>
          <p>
            Anonymity is a shield for authentic expression, not a weapon. You agree not to use Tellza for:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>Threats of physical harm, stalking, non-consensual sexual content, or violence.</li>
            <li>Coordinated targeted harassment or intimidation campaigns against any individual.</li>
            <li>Commercial automated bulk spamming, phishing, or malware distribution.</li>
            <li>Impersonating prominent individuals or entities to deceive senders.</li>
          </ul>

          <h2 className="text-lg font-bold text-foreground tracking-tight pt-4">
            3. Content Moderation & Space Suspension
          </h2>
          <p>
            Tellza reserves the right to suspend or rate-limit spaces or public URLs that violate these terms or generate severe
            abuse reports. Because Tellza cannot inspect ciphertext, actions are taken based on public profile metadata, public
            answer cards, rate limit thresholds, and user-submitted decrypted evidence.
          </p>

          <h2 className="text-lg font-bold text-foreground tracking-tight pt-4">
            4. Limitation of Liability
          </h2>
          <p>
            The service is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without warranties of any kind.
            Tellza shall not be liable for lost keys, unrecoverable messages resulting from device loss, or network interruptions.
          </p>
        </section>
      </main>
    </div>
  );
}
