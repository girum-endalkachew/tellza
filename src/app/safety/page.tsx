import React from "react";
import Link from "next/link";
import { TellzaLogo } from "@/components/tellza-logo";
import { ArrowLeft, ShieldCheck, HeartHandshake, Eye, Flag, UserX } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function SafetyPage() {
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
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Safety & Anti-Harassment</span>
        </span>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto p-4 sm:p-6 md:p-10 space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground font-mono">
            Safety Center
          </h1>
          <p className="text-xs text-muted-foreground mt-2 font-mono">
            Balancing mathematical privacy with robust human dignity and harassment prevention.
          </p>
        </div>

        {/* Safety Tools in Tellza */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-foreground tracking-tight">
            Built-in Recipient Defense Controls
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-card border border-border space-y-2">
              <UserX className="w-5 h-5 text-amber-400" />
              <h3 className="text-sm font-semibold text-foreground">1-Click Inflow Pause</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Feel overwhelmed? Instantly pause incoming messages in your Privacy Settings. Your public link will stop accepting submissions immediately.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-card border border-border space-y-2">
              <Eye className="w-5 h-5 text-primary" />
              <h3 className="text-sm font-semibold text-foreground">Zero Broadcast Without Consent</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Messages are 100% private to you. Nothing is ever made public unless you choose to create and publish a Q&amp;A Answer Card.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-card border border-border space-y-2">
              <HeartHandshake className="w-5 h-5 text-sky-400" />
              <h3 className="text-sm font-semibold text-foreground">Prompt Starter Control</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Guide anonymous visitors towards thoughtful questions using Question Prompt Studio chips rather than open-ended vitriol.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-card border border-border space-y-2">
              <Flag className="w-5 h-5 text-destructive" />
              <h3 className="text-sm font-semibold text-foreground">Moderation Reporting</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                If someone abuses the protocol to send threats or illicit content, you can submit an abuse report for rapid network intervention.
              </p>
            </div>
          </div>
        </div>

        {/* Emergency Resources */}
        <div className="p-5 rounded-2xl bg-muted/30 border border-border space-y-3">
          <h3 className="text-sm font-semibold text-foreground">Crisis & Support Resources</h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            If you or someone you know is in immediate danger or facing acute mental health crisis:
          </p>
          <ul className="text-xs text-muted-foreground space-y-1.5 list-disc pl-5">
            <li>
              <strong>US / Canada:</strong> Call or text <strong>988</strong> (Suicide &amp; Crisis Lifeline)
            </li>
            <li>
              <strong>UK:</strong> Call <strong>111</strong> or <strong>999</strong> for emergency services
            </li>
            <li>
              <strong>International:</strong> Find confidential support at{" "}
              <a
                href="https://findahelpline.com"
                target="_blank"
                rel="noreferrer"
                className="text-primary hover:underline"
              >
                findahelpline.com
              </a>
            </li>
          </ul>
        </div>

        <div className="pt-2 flex items-center justify-between">
          <Link href="/report">
            <Button variant="outline" className="h-10 text-xs font-semibold rounded-xl text-destructive border-destructive/30 hover:bg-destructive/10">
              <Flag className="w-3.5 h-3.5 mr-1.5" />
              <span>Submit Abuse Report</span>
            </Button>
          </Link>
          <Link href="/">
            <Button className="h-10 text-xs font-semibold rounded-xl bg-primary text-primary-foreground">
              Return Home
            </Button>
          </Link>
        </div>
      </main>
    </div>
  );
}
