import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUserContext } from "@/shared/auth/session";
import { PlatformShellNav } from "@/shared/ui/navigation";
import { BrandLogo } from "@/shared/ui/brand-logo";

async function NavWithUser() {
  const user = await getCurrentUserContext();
  return <PlatformShellNav user={user} />;
}

function NavSkeleton() {
  return (
    <header className="h-14 border-b border-border flex items-center gap-3 px-3 sm:px-4 sticky top-0 bg-background/85 backdrop-blur z-30">
      <Link href="/" aria-label="DEVTHER Home">
        <BrandLogo size={24} />
      </Link>
      <div className="flex-1" />
      <div className="h-8 w-28 rounded-full bg-muted animate-pulse" />
    </header>
  );
}

export default function PlatformLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-background pb-[calc(4.25rem+env(safe-area-inset-bottom))] md:pb-0">
      <Suspense fallback={<NavSkeleton />}>
        <NavWithUser />
      </Suspense>
      <main className="flex-1 min-w-0">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-6">
          {children}
        </div>
      </main>
    </div>
  );
}
