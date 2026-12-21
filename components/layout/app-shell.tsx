"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { NAV_ITEMS } from "./nav-items";
import { ThemeToggle } from "./theme-toggle";
import { requestPersistentStorage } from "@/lib/indexeddb/storage";
import { registerServiceWorker } from "./register-sw";

function isActive(pathname: string, href: string) {
  const p = pathname.endsWith("/") ? pathname : pathname + "/";
  return href === "/" ? p === "/" : p.startsWith(href);
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          onClick={onNavigate}
          aria-current={isActive(pathname, href) ? "page" : undefined}
          className={cn(
            "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm",
            isActive(pathname, href)
              ? "bg-accent text-accent-ink font-medium"
              : "text-ink hover:bg-line/50",
          )}
        >
          <Icon size={18} />
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    registerServiceWorker();
    void requestPersistentStorage();
  }, []);

  return (
    <div className="min-h-dvh md:flex">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex md:w-60 md:shrink-0 md:flex-col md:gap-4 md:border-r md:border-line md:bg-surface md:p-4 md:sticky md:top-0 md:h-dvh md:overflow-y-auto">
        <div className="px-3 py-2 text-lg font-semibold">日本語 Local</div>
        <NavLinks />
        <div className="mt-auto"><ThemeToggle /></div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-surface px-3 py-2 md:hidden">
        <Button variant="ghost" aria-label="Open menu" onClick={() => setOpen(true)} className="px-3">
          <Menu size={20} />
        </Button>
        <span className="font-semibold">日本語 Local</span>
        <ThemeToggle />
      </header>

      {open && (
        <div className="fixed inset-0 z-30 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button className="absolute inset-0 bg-black/40" aria-label="Close menu" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-64 overflow-y-auto bg-surface p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="px-3 text-lg font-semibold">日本語 Local</span>
              <Button variant="ghost" aria-label="Close menu" onClick={() => setOpen(false)} className="px-3">
                <X size={18} />
              </Button>
            </div>
            <NavLinks onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 md:px-8 md:py-10">{children}</main>
    </div>
  );
}
