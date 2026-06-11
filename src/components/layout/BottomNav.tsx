"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3, ClipboardList, FileText, Home, Settings, Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useMode } from "@/hooks/useMode";

const NAV_ITEMS = [
  { href: "/properties", label: "物件",  icon: Home },
  { href: "/surveys",    label: "調査",  icon: ClipboardList },
  { href: "/estimates",  label: "見積",  icon: FileText },
  { href: "/customers",  label: "顧客",  icon: Users },
  { href: "/reports",    label: "分析",  icon: BarChart3 },
  { href: "/settings",   label: "設定",  icon: Settings },
];

export function BottomNav() {
  const pathname = usePathname();
  const router   = useRouter();
  const { mode } = useMode();

  // Hide bottom nav inside the room measurement full-screen page
  const isFullScreen = pathname.includes("/rooms/");
  if (isFullScreen) return null;

  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 z-40 flex"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex-1 flex flex-col items-center justify-center gap-0.5",
              "min-h-[50px] py-1.5 text-[10px] font-medium transition-colors",
              active ? "text-blue-600" : "text-slate-400"
            )}
          >
            <Icon
              size={22}
              strokeWidth={active ? 2.5 : 1.8}
              className={active ? "text-blue-600" : "text-slate-400"}
            />
            <span className="leading-tight">{label}</span>
          </Link>
        );
      })}

      {/* Mode indicator dot */}
      {mode && (
        <div
          className={cn(
            "absolute top-1 right-1 w-2 h-2 rounded-full",
            mode === "survey" ? "bg-blue-500" : "bg-emerald-500"
          )}
        />
      )}
    </nav>
  );
}
