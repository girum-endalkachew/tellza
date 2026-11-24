"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useVault } from "@/lib/vault/vault-context";

export default function AppPage() {
  const router = useRouter();
  const { activeSpace, spaces, status } = useVault();

  useEffect(() => {
    if (status === "loading") return;
    if (activeSpace) {
      router.replace(`/app/${activeSpace.spaceId}/inbox`);
    } else if (spaces && spaces.length > 0) {
      router.replace(`/app/${spaces[0].spaceId}/inbox`);
    } else {
      router.replace("/");
    }
  }, [activeSpace, spaces, status, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
      <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
    </div>
  );
}
