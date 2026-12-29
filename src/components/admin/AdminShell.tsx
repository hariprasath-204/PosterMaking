"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Award,
  CalendarClock,
  Gavel,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  RotateCcw,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useToast } from "@/components/ui/Toast";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/event", label: "Event & Classes", icon: Sparkles },
  { href: "/admin/timer", label: "Event Timer", icon: CalendarClock },
  { href: "/admin/students", label: "Students", icon: Users },
  { href: "/admin/posters", label: "Posters", icon: ImageIcon },
  { href: "/admin/judge-account", label: "Judge Account", icon: Gavel },
  { href: "/admin/leaderboard", label: "Leaderboard", icon: Award },
  { href: "/admin/reset", label: "Reset All", icon: RotateCcw },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();
  const shouldReduceMotion = useReducedMotion();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "admin" }),
      });
      router.push("/admin/login");
      router.refresh();
    } catch {
      showToast({
        type: "error",
        title: "Logout failed",
        message: "Please try again.",
      });
    } finally {
      setLoggingOut(false);
    }
  };

  const navContent = (
    <div className="flex h-full flex-col bg-plum text-paper">
      <div className="flex items-center justify-between border-b border-paper/15 px-5 py-4">
        <div>
          <p className="font-display text-lg font-bold tracking-tight text-paper">
            PosterVerse
          </p>
          <p className="text-xs text-paper/75">Admin Studio</p>
        </div>
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setDrawerOpen(false)}
          className="rounded-lg p-1.5 text-paper/80 hover:bg-paper/10 lg:hidden cursor-pointer"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="Admin navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setDrawerOpen(false)}
              className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-marigold font-semibold text-ink shadow-xs"
                  : "text-paper/90 hover:bg-paper/10 hover:text-paper"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-paper/15 p-3">
        <button
          type="button"
          disabled={loggingOut}
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-paper/90 hover:bg-paper/10 hover:text-paper disabled:opacity-60 cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{loggingOut ? "Logging out…" : "Logout"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-1 bg-paper">
      {/* Desktop fixed sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile slide-in drawer */}
      <AnimatePresence>
        {drawerOpen ? (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-ink/55"
              aria-hidden="true"
            />
            <motion.aside
              initial={shouldReduceMotion ? { opacity: 0 } : { x: "-100%" }}
              animate={shouldReduceMotion ? { opacity: 1 } : { x: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { x: "-100%" }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="relative z-10 h-full w-72 max-w-[85vw] shadow-xl"
            >
              {navContent}
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-ink/10 bg-paper/95 px-4 py-3 backdrop-blur-xs lg:hidden">
          <button
            type="button"
            aria-label="Open navigation menu"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-ink/15 bg-mist/60 px-3 py-2 text-sm font-medium text-ink cursor-pointer"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
            <span>Menu</span>
          </button>
          <span className="font-display text-base font-bold text-plum">
            PosterVerse Admin
          </span>
        </header>

        <main className="w-full flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
