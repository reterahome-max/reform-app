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
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!firebaseUser) return null;

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar />

      {/*
       * Main content:
       *  default : ml-0   (no sidebar on mobile)
       *  md      : ml-16  (icon-only sidebar 64px)
       *  xl      : ml-64  (full sidebar 256px)
       *
       * Bottom padding:
       *  default : pb for bottom nav + safe area
       *  md+     : no extra padding needed
       */}
      <main
        className="flex-1 overflow-y-auto ml-0 md:ml-16 xl:ml-64"
        style={{
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
        } as React.CSSProperties}
      >
        {/* Responsive content padding */}
        <div className="p-4 md:p-6 xl:p-8 pb-20 md:pb-6 xl:pb-8">
          {children}
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
