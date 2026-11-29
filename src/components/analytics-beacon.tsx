"use client";

import { useEffect, useRef, Suspense } from "react";
import { usePathname } from "next/navigation";

function AnalyticsBeaconInner() {
  const pathname = usePathname();
  const lastTrackedPath = useRef<string | null>(null);

  useEffect(() => {
    // Avoid double firing for the same path in React Strict Mode
    if (!pathname || lastTrackedPath.current === pathname) return;
    lastTrackedPath.current = pathname;

    // Do not track admin portal visits
    if (pathname.startsWith("/portal-9x2k") || pathname.startsWith("/api/")) {
      return;
    }

    try {
      const payload = JSON.stringify({
        path: pathname,
        referrer: typeof document !== "undefined" ? document.referrer : "",
      });

      if (typeof navigator !== "undefined" && navigator.sendBeacon) {
        const blob = new Blob([payload], { type: "application/json" });
        navigator.sendBeacon("/api/analytics/track", blob);
      } else {
        fetch("/api/analytics/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      }
    } catch {}
  }, [pathname]);

  return null;
}

export function AnalyticsBeacon() {
  return (
    <Suspense fallback={null}>
      <AnalyticsBeaconInner />
    </Suspense>
  );
}
