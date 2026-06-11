"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home, ClipboardList, FileText, Users, BarChart3,
  LogOut, RefreshCw, HelpCircle, Wrench, BookOpen, Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { logOut } from "@/lib/firebase/auth";
import { useAuth } from "@/hooks/useAuth";
import { useMode } from "@/hooks/useMode";
import { useTour } from "@/hooks/useTour";

const navItems = [
  { href: "/properties", label: "物件一覧",  icon: Home },
  { href: "/surveys",    label: "調査管理",  icon: ClipboardList },
  { href: "/estimates",  label: "見積管理",  icon: FileText },
  { href: "/customers",  label: "顧客管理",  icon: Users },
  { href: "/reports",    label: "レポート",  icon: BarChart3 },
];

const bottomNavItems = [
  { href: "/master",   label: "単価マスタ", icon: BookOpen },
  { href: "/settings", label: "設定",       icon: Settings },
];

const MODE_LABEL: Record<"survey" | "customer", string> = {
  survey:   "現地調査",
  customer: "お客様提示",
};
const MODE_DOT: Record<"survey" | "customer", string> = {
  survey:   "bg-blue-500",
  customer: "bg-emerald-500",
};

function NavLink({
  href, label, icon: Icon, active, iconSize = 20,
}: {
  href: string; label: string; icon: React.ElementType;
  active: boolean; iconSize?: number;
}) {
  return (
    <Link
      href={href}
      title={label}
      className={cn(
        "flex items-center rounded-lg text-sm font-medium transition-colors",
        /* Tablet (md): centered icon only */
        "justify-center px-2 py-3 min-h-[44px]",
        /* PC (xl): icon + label, left-aligned */
        "xl:justify-start xl:px-3 xl:py-2.5 xl:gap-3",
        active
          ? "bg-blue-50 text-blue-700"
          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
      )}
    >
      <Icon
        size={iconSize}
        className={cn("shrink-0", active ? "text-blue-600" : "text-slate-400")}
      />
      <span className="hidden xl:inline truncate">{label}</span>
    </Link>
  );
}

export function Sidebar() {
  const pathname          = usePathname();
  const router            = useRouter();
  const { user, firebaseUser } = useAuth();
  const { mode, setMode } = useMode();
  const { startTour }     = useTour();

  const handleLogout = async () => {
    await logOut();
    setMode(null);
    router.push("/login");
  };

  const handleGuide = () => {
    startTour();
    router.push("/mode-select");
  };

  return (
    /*
     * Layout:
     *  default (<768px) : hidden — mobile uses BottomNav
     *  md (768-1279px)  : icon-only sidebar  w-16
     *  xl (1280px+)     : full sidebar        w-64
     */
    <aside
      className={cn(
        "hidden md:flex md:flex-col",
        "md:w-16 xl:w-64",
        "bg-white border-r border-slate-200 h-screen fixed left-0 top-0 shadow-sm z-30",
        "transition-[width] duration-200"
      )}
    >
      {/* Logo */}
      <div className="shrink-0 border-b border-slate-100 flex items-center justify-center xl:justify-start px-3 py-4 xl:px-5 xl:py-5 xl:gap-3">
        <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center shrink-0">
          <Wrench size={18} className="text-white" />
        </div>
        <div className="hidden xl:block">
          <h1 className="text-[15px] font-bold text-slate-900 leading-tight">ReformPro</h1>
          <p className="text-[11px] text-slate-400">現地調査・見積システム</p>
        </div>
      </div>

      {/* Mode badge — full sidebar (xl) */}
      {mode && (
        <div className="shrink-0 hidden xl:flex mx-3 mt-3 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full shrink-0 ${MODE_DOT[mode]}`} />
            <span className="text-xs font-medium text-slate-600">{MODE_LABEL[mode]}モード</span>
          </div>
          <button
            onClick={() => { setMode(null); router.push("/mode-select"); }}
            className="text-slate-400 hover:text-slate-600 transition-colors"
            title="モード切替"
          >
            <RefreshCw size={13} />
          </button>
        </div>
      )}

      {/* Mode dot — icon sidebar (md only) */}
      {mode && (
        <div className="shrink-0 flex xl:hidden justify-center mt-3">
          <div
            className={`w-2.5 h-2.5 rounded-full ${MODE_DOT[mode]}`}
            title={`${MODE_LABEL[mode]}モード`}
          />
        </div>
      )}

      {/* Main nav */}
      <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto xl:px-3">
        {navItems.map(({ href, label, icon }) => (
          <NavLink
            key={href} href={href} label={label} icon={icon}
            active={pathname.startsWith(href)}
          />
        ))}
      </nav>

      {/* Bottom items */}
      <div className="shrink-0 px-2 pb-1 space-y-0.5 xl:px-3">
        {bottomNavItems.map(({ href, label, icon }) => (
          <NavLink
            key={href} href={href} label={label} icon={icon}
            active={pathname.startsWith(href)}
          />
        ))}
      </div>

      {/* Guide */}
      <div className="shrink-0 px-2 pb-2 xl:px-3">
        <button
          onClick={handleGuide}
          title="ガイドツアー"
          className={cn(
            "flex items-center rounded-lg text-sm font-medium text-blue-600 hover:bg-blue-50 transition-colors w-full min-h-[44px]",
            "justify-center px-2 py-2.5",
            "xl:justify-start xl:px-3 xl:gap-2.5"
          )}
        >
          <HelpCircle size={20} />
          <span className="hidden xl:inline">ガイドツアー</span>
        </button>
      </div>

      {/* User + Logout */}
      <div className="shrink-0 px-2 pb-4 border-t border-slate-100 pt-3 xl:px-3">
        <div className="hidden xl:block px-3 py-1 text-xs text-slate-400 truncate mb-1">
          {firebaseUser?.isAnonymous ? "ゲスト" : (user?.displayName ?? user?.email ?? "ユーザー")}
        </div>
        <button
          onClick={handleLogout}
          title="ログアウト"
          className={cn(
            "flex items-center rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors w-full min-h-[44px]",
            "justify-center px-2 py-2.5",
            "xl:justify-start xl:px-3 xl:gap-3"
          )}
        >
          <LogOut size={20} className="text-slate-400 shrink-0" />
          <span className="hidden xl:inline">ログアウト</span>
        </button>
      </div>
    </aside>
  );
}
