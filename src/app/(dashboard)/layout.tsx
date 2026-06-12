"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "@/components/layout/Sidebar";
import { BottomNav } from "@/components/layout/BottomNav";
import { useAuth } from "@/hooks/useAuth";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { firebaseUser, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !firebaseUser) {
      router.push("/login");
    }
  }, [firebaseUser, loading, router]);

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!firebaseUser) return null;

  return (
    /*
     * fixed inset-0: locks to the actual visible viewport (avoids 100vh mobile Safari bug).
     * overflow-hidden: prevents the shell itself from scrolling.
     * Only <main> scrolls.
     */
    <div className="fixed inset-0 flex bg-slate-50 overflow-hidden">
      <Sidebar />

      {/*
       * Scroll container — fills remaining width after sidebar.
       *  mobile  : ml-0   (no sidebar)
       *  md      : ml-16  (icon sidebar 64 px)
       *  xl      : ml-64  (full sidebar 256 px)
       *
       * padding-bottom on mobile covers bottom nav (50 px) + iPhone home bar
       * via env(safe-area-inset-bottom). On md+ there is no bottom nav so
       * standard padding is sufficient.
       */}
      <main
        className="flex-1 overflow-y-auto ml-0 md:ml-16 xl:ml-64 app-main"
        style={{
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
        } as React.CSSProperties}
      >
        <div className="p-4 md:p-6 xl:p-8 pb-24 md:pb-6 xl:pb-8">
          {children}
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
