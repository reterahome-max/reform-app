"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { ChevronRight, X } from "lucide-react";
import { useTour, TOTAL_STEPS } from "@/hooks/useTour";
import { useMode } from "@/hooks/useMode";

interface StepCfg {
  pageMatch: (p: string) => boolean;
  selector: string;
  badge: string;
  title: string;
  description: string;
  nextPage: string | null;
}

const STEPS: StepCfg[] = [
  {
    pageMatch: (p) => p === "/mode-select",
    selector: '[data-tour="mode-survey-card"]',
    badge: "1 / 4",
    title: "モード選択",
    description: "現地調査モードで計測・見積もりを作成できます",
    nextPage: "/properties",
  },
  {
    pageMatch: (p) => p === "/properties",
    selector: '[data-tour="new-property-btn"]',
    badge: "2 / 4",
    title: "物件一覧",
    description: "＋ボタンから新規物件を作成してください",
    nextPage: "/properties/new",
  },
  {
    pageMatch: (p) => p === "/properties/new",
    selector: '[data-tour="building-type-section"]',
    badge: "3 / 4",
    title: "物件作成",
    description: "建物種別と間取りを選択してください",
    nextPage: null,
  },
  {
    pageMatch: (p) => /^\/properties\/[^/]+\/rooms\/[^/]+$/.test(p),
    selector: '[data-tour="direction-tabs"]',
    badge: "4 / 4",
    title: "計測ガイド",
    description: "方角ごとに写真と寸法を入力してください",
    nextPage: null,
  },
];

const TOOLTIP_W = 300;
const PAD = 10;

export function TourOverlay() {
  const { isActive, step, advance, skip } = useTour();
  const { setMode } = useMode();
  const router = useRouter();
  const pathname = usePathname();

  const [rect, setRect] = useState<DOMRect | null>(null);
  const [visible, setVisible] = useState(false);

  const cfg = STEPS[step];
  const onPage = isActive && (cfg?.pageMatch(pathname) ?? false);

  useEffect(() => {
    if (!onPage) { setRect(null); setVisible(false); return; }

    setVisible(false);
    const measure = () => {
      const el = document.querySelector(cfg.selector);
      if (el) {
        setRect(el.getBoundingClientRect());
        el.scrollIntoView({ behavior: "smooth", block: "nearest" });
      } else {
        setRect(null);
      }
      setTimeout(() => setVisible(true), 50);
    };

    const t = setTimeout(measure, 250);
    window.addEventListener("resize", measure, { passive: true });
    return () => { clearTimeout(t); window.removeEventListener("resize", measure); };
  }, [onPage, step, pathname, cfg?.selector]);

  if (!isActive || !onPage) return null;

  const isLast = step === TOTAL_STEPS - 1;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1200;

  // ── Tooltip position ──────────────────────────────────────────────────────
  let tooltipStyle: React.CSSProperties = {};
  let arrowDir: "up" | "down" | null = null;
  let arrowOffset = TOOLTIP_W / 2;

  if (rect) {
    const cx    = rect.left + rect.width / 2;
    const left  = Math.max(16, Math.min(cx - TOOLTIP_W / 2, vw - TOOLTIP_W - 16));
    arrowOffset = cx - left;

    if (vh - (rect.bottom + PAD) >= 200) {
      tooltipStyle = { top: rect.bottom + PAD + 12, left };
      arrowDir = "up";
    } else {
      tooltipStyle = { top: Math.max(16, rect.top - PAD - 12 - 200), left };
      arrowDir = "down";
    }
  } else {
    tooltipStyle = { top: "50%", left: "50%", transform: "translate(-50%,-50%)" };
  }

  const handleNext = () => {
    if (step === 0) setMode("survey");
    advance();
    if (cfg.nextPage) router.push(cfg.nextPage);
  };

  return (
    <>
      {/* Transparent click-blocker */}
      <div
        className="fixed inset-0"
        style={{ zIndex: 9997 }}
        onClick={(e) => e.stopPropagation()}
      />

      {/* Spotlight  ── box-shadow creates darkness, transparent centre shows element */}
      {rect && (
        <div
          className="fixed pointer-events-none"
          style={{
            zIndex: 9998,
            top:    rect.top    - PAD,
            left:   rect.left   - PAD,
            width:  rect.width  + PAD * 2,
            height: rect.height + PAD * 2,
            borderRadius: 14,
            backgroundColor: "transparent",
            boxShadow: [
              "0 0 0 9999px rgba(0,0,0,0.62)",
              "0 0 0 2px rgba(255,255,255,0.55)",
              "0 0 24px 6px rgba(37,99,235,0.35)",
            ].join(", "),
            opacity: visible ? 1 : 0,
            transition: "opacity 0.25s ease, top 0.35s cubic-bezier(0.4,0,0.2,1), left 0.35s cubic-bezier(0.4,0,0.2,1), width 0.35s cubic-bezier(0.4,0,0.2,1), height 0.35s cubic-bezier(0.4,0,0.2,1)",
          }}
        />
      )}

      {/* Dark backdrop for no-rect case */}
      {!rect && (
        <div className="fixed inset-0 bg-black/60" style={{ zIndex: 9997 }} />
      )}

      {/* Tooltip card */}
      <div
        className="fixed"
        style={{ zIndex: 9999, width: TOOLTIP_W, opacity: visible ? 1 : 0, transition: "opacity 0.3s ease", ...tooltipStyle }}
      >
        {/* Arrow ↑ */}
        {arrowDir === "up" && (
          <div
            className="absolute -top-[7px] w-3.5 h-3.5 bg-white rotate-45 shadow-sm"
            style={{ left: Math.min(Math.max(12, arrowOffset - 7), TOOLTIP_W - 24) }}
          />
        )}

        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden ring-1 ring-slate-200/60">
          {/* Top accent */}
          <div className="h-1 bg-gradient-to-r from-blue-500 to-blue-700" />

          <div className="p-5">
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                STEP {cfg.badge}
              </span>
              <button
                onClick={skip}
                className="w-7 h-7 flex items-center justify-center rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                style={{ pointerEvents: "auto" }}
              >
                <X size={14} />
              </button>
            </div>

            <h3 className="font-bold text-slate-900 text-[15px] mb-1.5 leading-tight">{cfg.title}</h3>
            <p className="text-sm text-slate-500 leading-relaxed mb-4">{cfg.description}</p>

            {/* Progress pips */}
            <div className="flex items-center gap-1.5 mb-4">
              {Array.from({ length: TOTAL_STEPS }, (_, i) => (
                <div
                  key={i}
                  className={[
                    "h-1.5 rounded-full transition-all duration-300",
                    i === step  ? "w-6 bg-blue-600"  :
                    i < step    ? "w-3 bg-blue-300"   : "w-3 bg-slate-200",
                  ].join(" ")}
                />
              ))}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between">
              <button
                onClick={skip}
                className="text-sm text-slate-400 hover:text-slate-600 transition-colors px-1"
                style={{ pointerEvents: "auto" }}
              >
                スキップ
              </button>
              <button
                onClick={handleNext}
                className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-all"
                style={{ pointerEvents: "auto" }}
              >
                {isLast ? "さっそく始める" : "次へ"}
                {!isLast && <ChevronRight size={14} />}
              </button>
            </div>
          </div>
        </div>

        {/* Arrow ↓ */}
        {arrowDir === "down" && (
          <div
            className="absolute -bottom-[7px] w-3.5 h-3.5 bg-white rotate-45 shadow-sm"
            style={{ left: Math.min(Math.max(12, arrowOffset - 7), TOOLTIP_W - 24) }}
          />
        )}
      </div>
    </>
  );
}
