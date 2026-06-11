import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/layout/AuthProvider";
import { ModeProvider } from "@/components/layout/ModeProvider";
import { TourProvider } from "@/components/tour/TourProvider";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "ReformPro - 現地調査・自動見積システム",
  description: "リフォーム現地調査と自動見積を効率化するWebアプリケーション",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full bg-slate-50 text-slate-900">
        <AuthProvider>
          <ModeProvider>
            <TourProvider>{children}</TourProvider>
          </ModeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
