"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardList, Monitor, Lock, Delete, Wrench } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useMode } from "@/hooks/useMode";
import { CUSTOMER_MODE_PIN } from "@/constants";

export default function ModeSelectPage() {
  const { firebaseUser, loading } = useAuth();
  const { setMode } = useMode();
  const router = useRouter();

  const [showPin, setShowPin] = useState(false);
  const [pin,    setPin]    = useState("");
  const [pinErr, setPinErr] = useState("");

  useEffect(() => {
    if (!loading && !firebaseUser) router.replace("/login");
  }, [firebaseUser, loading, router]);

  const handleSurveyMode = () => {
    setMode("survey");
    router.push("/properties");
  };

  const openPin = () => {
    setPin("");
    setPinErr("");
    setShowPin(true);
  };

  const handleKey = (k: number | "del") => {
    if (k === "del") { setPin((p) => p.slice(0, -1)); setPinErr(""); return; }
    if (pin.length >= 4) return;
    const next = pin + String(k);
    setPin(next);
    if (next.length === 4) {
      if (next === CUSTOMER_MODE_PIN) {
        setMode("customer");
        router.push("/properties");
      } else {
        setPinErr("PINが正しくありません");
        setTimeout(() => setPin(""), 600);
      }
    }
  };

  if (loading || !firebaseUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  const keypad = [1, 2, 3, 4, 5, 6, 7, 8, 9, "", 0, "del"] as const;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-slate-100 flex flex-col items-center justify-center p-6">
      {/* ロゴ */}
      <div className="text-center mb-12">
        <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-blue-200">
          <Wrench size={30} className="text-white" />
        </div>
        <h1 className="text-3xl font-bold text-slate-900">ReformPro</h1>
        <p className="text-slate-500 mt-1.5 text-sm">現地調査・自動見積システム</p>
      </div>

      {/* モードカード */}
      <div className="flex flex-col sm:flex-row gap-4 w-full max-w-xl">
        {/* 現地調査モード */}
        <button
          data-tour="mode-survey-card"
          onClick={handleSurveyMode}
          className="flex-1 bg-white hover:bg-blue-50 border-2 border-slate-200 hover:border-blue-400 rounded-2xl p-7 text-left transition-all duration-200 hover:shadow-lg group focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
        >
          <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center mb-5 group-hover:bg-blue-500 transition-colors shadow-sm shadow-blue-200">
            <ClipboardList size={24} className="text-white" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 mb-1.5">現地調査モード</h2>
          <p className="text-slate-500 text-sm leading-relaxed">
            物件の調査記録・写真撮影・<br />見積書の作成ができます
          </p>
        </button>

        {/* お客様提示モード */}
        <button
          onClick={openPin}
          className="flex-1 bg-white hover:bg-emerald-50 border-2 border-slate-200 hover:border-emerald-400 rounded-2xl p-7 text-left transition-all duration-200 hover:shadow-lg group focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2"
        >
          <div className="w-12 h-12 bg-emerald-600 rounded-xl flex items-center justify-center mb-5 group-hover:bg-emerald-500 transition-colors shadow-sm shadow-emerald-200">
            <Monitor size={24} className="text-white" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 mb-1.5">お客様提示モード</h2>
          <p className="text-slate-500 text-sm leading-relaxed">
            調査結果・見積書を<br />わかりやすくご提示できます
          </p>
          <div className="mt-3.5 flex items-center gap-1.5 text-emerald-600">
            <Lock size={12} />
            <span className="text-xs font-semibold">PIN保護</span>
          </div>
        </button>
      </div>

      {/* PINモーダル */}
      {showPin && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setShowPin(false); }}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xs p-7 border border-slate-100">
            <h3 className="text-xl font-bold text-slate-900 text-center">PIN入力</h3>
            <p className="text-slate-500 text-sm text-center mt-1 mb-6">
              お客様提示モードに切り替えます
            </p>

            {/* ドット */}
            <div className="flex justify-center gap-3 mb-2">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className={`w-3.5 h-3.5 rounded-full border-2 transition-all duration-150 ${
                    pin.length > i ? "bg-emerald-500 border-emerald-500" : "border-slate-300"
                  }`}
                />
              ))}
            </div>

            {pinErr && (
              <p className="text-red-500 text-xs text-center mt-2 mb-1">{pinErr}</p>
            )}

            <div className="grid grid-cols-3 gap-2 mt-5">
              {keypad.map((key, i) => {
                if (key === "") return <div key={i} />;
                return (
                  <button
                    key={i}
                    onClick={() => handleKey(key as number | "del")}
                    className="h-14 rounded-xl text-lg font-semibold bg-slate-100 hover:bg-slate-200 active:bg-slate-300 transition-colors flex items-center justify-center"
                  >
                    {key === "del" ? <Delete size={18} className="text-slate-500" /> : key}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => setShowPin(false)}
              className="mt-5 w-full text-sm text-slate-400 hover:text-slate-600 transition-colors"
            >
              キャンセル
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
