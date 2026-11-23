"use client";

import { use, useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";

function InboxRedirectInner({
  params,
}: {
  params: Promise<{ spaceId: string }>;
}) {
  const { spaceId } = use(params);
  const router = useRouter();

  useEffect(() => {
    router.replace(`/app/${spaceId}/inbox`);
  }, [router, spaceId]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export default function InboxRedirect(props: {
  params: Promise<{ spaceId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center p-4">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <InboxRedirectInner {...props} />
    </Suspense>
  );
}
