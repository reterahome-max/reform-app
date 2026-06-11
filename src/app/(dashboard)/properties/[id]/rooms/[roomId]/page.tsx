"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, ArrowRight, Camera, CheckCircle2,
  DoorOpen, RectangleHorizontal, Save, X,
} from "lucide-react";
import { getRoom, updateRoom } from "@/lib/firebase/rooms";
import { getRooms } from "@/lib/firebase/rooms";
import { calcWallGrossArea, calcWallNetArea, defaultWalls, deriveRoomStatus } from "@/lib/utils/rooms";
import { FloorPlanSVG } from "@/components/measurement/FloorPlanSVG";
import type { MeasurementRoom, WallMeasurement, Opening, Direction } from "@/types";

const DIRECTION_ORDER: Direction[] = ["north", "east", "south", "west"];
const DIR_LABEL: Record<Direction, string> = {
  north: "北面", east: "東面", south: "南面", west: "西面",
};
const DIR_DESC: Record<Direction, string> = {
  north: "入口から見て奥の壁",
  east:  "右側の壁",
  south: "手前（入口側）の壁",
  west:  "左側の壁",
};

function newOpening(type: "door" | "window"): Opening {
  return {
    id: crypto.randomUUID(), type,
    label: type === "door" ? "ドア" : "窓",
    width:  type === "door" ? 0.9 : 1.6,
    height: type === "door" ? 2.0 : 0.9,
  };
}

function toDisplay(meters: number, unit: "m" | "cm"): string {
  if (meters === 0) return "";
  return unit === "cm" ? String(Math.round(meters * 100)) : meters.toFixed(2);
}
function toMeters(val: string, unit: "m" | "cm"): number {
  const n = parseFloat(val);
  if (isNaN(n) || n <= 0) return 0;
  return unit === "cm" ? n / 100 : n;
}

export default function RoomMeasurementPage() {
  const { id: propertyId, roomId } = useParams<{ id: string; roomId: string }>();
  const router = useRouter();

  const [room, setRoom]       = useState<MeasurementRoom | null>(null);
  const [walls, setWalls]     = useState<WallMeasurement[]>(defaultWalls());
  const [activeDir, setActiveDir] = useState<Direction>("north");
  const [unit, setUnit]       = useState<"m" | "cm">("m");
  const [saving, setSaving]   = useState(false);
  const [saved, setSaved]     = useState(false);
  const [allRooms, setAllRooms] = useState<{ id: string; name: string }[]>([]);
  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!propertyId || !roomId) return;
    Promise.all([getRoom(propertyId, roomId), getRooms(propertyId)]).then(([r, rooms]) => {
      if (r) {
        setRoom(r);
        setWalls(r.walls.length === 4 ? r.walls : defaultWalls());
      }
      setAllRooms(rooms.map((r) => ({ id: r.id, name: r.name })));
    });
  }, [propertyId, roomId]);

  const wallIndex  = DIRECTION_ORDER.indexOf(activeDir);
  const currentWall = walls[wallIndex];
  const grossArea  = calcWallGrossArea(currentWall);
  const netArea    = calcWallNetArea(currentWall);

  // ── Mutations ────────────────────────────────────────────────────────────
  const patchWall = useCallback((patch: Partial<WallMeasurement>) => {
    setWalls((prev) => prev.map((w, i) => i === wallIndex ? { ...w, ...patch } : w));
  }, [wallIndex]);

  const patchOpening = (id: string, patch: Partial<Opening>) => {
    patchWall({ openings: currentWall.openings.map((o) => o.id === id ? { ...o, ...patch } : o) });
  };
  const removeOpening = (id: string) => {
    patchWall({ openings: currentWall.openings.filter((o) => o.id !== id) });
  };

  // ── Save ─────────────────────────────────────────────────────────────────
  const save = useCallback(async (updatedWalls = walls) => {
    if (!room) return;
    setSaving(true);
    const finalWalls = updatedWalls.map((w) => ({ ...w, completed: w.width > 0 && w.height > 0 }));
    const status = deriveRoomStatus({ ...room, walls: finalWalls });
    try {
      await updateRoom(propertyId, roomId, { walls: finalWalls, status });
      setWalls(finalWalls);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  }, [room, walls, propertyId, roomId]);

  const switchDirection = async (dir: Direction) => {
    await save();
    setActiveDir(dir);
  };

  // ── Photo ─────────────────────────────────────────────────────────────────
  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    patchWall({ photoUrl: URL.createObjectURL(file) });
    e.target.value = "";
  };

  // ── Navigation ────────────────────────────────────────────────────────────
  const dirIdx   = DIRECTION_ORDER.indexOf(activeDir);
  const prevDir  = dirIdx > 0 ? DIRECTION_ORDER[dirIdx - 1] : null;
  const nextDir  = dirIdx < 3 ? DIRECTION_ORDER[dirIdx + 1] : null;
  const nextRoom = allRooms[allRooms.findIndex((r) => r.id === roomId) + 1];

  const handleComplete = async () => {
    await save();
    router.push(`/properties/${propertyId}/rooms`);
  };

  if (!room) {
    return (
      <div className="flex justify-center py-16">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  const completedWalls = walls.filter((w) => w.width > 0 && w.height > 0).length;

  // ── Two-panel layout — escapes the p-8 wrapper ───────────────────────────
  return (
    <div
      className="-m-4 md:-m-6 xl:-m-8 flex flex-col overflow-hidden bg-slate-50"
      style={{ height: "100dvh" } as React.CSSProperties}
    >
      {/* ── TOP FIXED: Header + Direction tabs ──────────────────────────────── */}
      <div className="shrink-0 bg-white border-b border-slate-100 px-5 pt-5 pb-3 shadow-sm">
        <div className="max-w-xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Link
                href={`/properties/${propertyId}/rooms`}
                className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors"
              >
                <ArrowLeft size={18} />
              </Link>
              <div>
                <h2 className="text-base font-bold text-slate-900 leading-tight">{room.name}</h2>
                <p className="text-[11px] text-slate-400">{completedWalls}/4 面計測済み</p>
              </div>
            </div>
            <button
              onClick={() => save()}
              disabled={saving}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors text-slate-600"
            >
              {saved ? <CheckCircle2 size={14} className="text-green-500" /> : <Save size={14} />}
              {saved ? "保存済み" : saving ? "保存中..." : "保存"}
            </button>
          </div>

          {/* Direction tabs */}
          <div data-tour="direction-tabs" className="grid grid-cols-4 gap-1.5">
            {DIRECTION_ORDER.map((dir) => {
              const w      = walls[DIRECTION_ORDER.indexOf(dir)];
              const done   = w.width > 0 && w.height > 0;
              const active = dir === activeDir;
              return (
                <button
                  key={dir}
                  onClick={() => switchDirection(dir)}
                  className={`py-2.5 rounded-xl text-sm font-semibold border-2 transition-all ${
                    active ? "border-blue-500 bg-blue-50 text-blue-700"
                    : done  ? "border-green-200 bg-green-50 text-green-700"
                    :         "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
                >
                  <div className="flex flex-col items-center gap-0.5">
                    <span>{DIR_LABEL[dir]}</span>
                    <div className={`w-1.5 h-1.5 rounded-full ${
                      active ? "bg-blue-500" : done ? "bg-green-400" : "bg-slate-200"
                    }`} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── MIDDLE SCROLLABLE: Form content ─────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        <div className="max-w-xl mx-auto space-y-3">

          {/* Wall description */}
          <p className="text-xs text-slate-500 px-1">
            <span className="font-semibold text-blue-600">{DIR_LABEL[activeDir]}</span>
            &nbsp;— {DIR_DESC[activeDir]}
          </p>

          {/* Photo area */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <input ref={photoInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePhoto} />
            {currentWall.photoUrl ? (
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={currentWall.photoUrl} alt="wall" className="w-full h-36 object-cover" />
                <button
                  onClick={() => patchWall({ photoUrl: "" })}
                  className="absolute top-2 right-2 w-7 h-7 bg-black/50 hover:bg-black/70 rounded-full flex items-center justify-center"
                >
                  <X size={13} className="text-white" />
                </button>
                <button
                  onClick={() => photoInputRef.current?.click()}
                  className="w-full py-2 text-sm text-blue-600 hover:bg-blue-50 flex items-center justify-center gap-1.5"
                >
                  <Camera size={13} /> 撮り直す
                </button>
              </div>
            ) : (
              <button
                onClick={() => photoInputRef.current?.click()}
                className="w-full h-24 flex flex-col items-center justify-center gap-1.5 text-slate-400 hover:bg-slate-50 transition-colors"
              >
                <Camera size={22} />
                <span className="text-xs font-medium">写真を撮影・選択</span>
              </button>
            )}
          </div>

          {/* Dimension input */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-slate-800 text-sm">寸法入力</h3>
              <div className="flex rounded-lg border border-slate-200 overflow-hidden text-xs">
                {(["m", "cm"] as const).map((u) => (
                  <button
                    key={u}
                    onClick={() => setUnit(u)}
                    className={`px-3 py-1.5 font-medium transition-colors ${
                      unit === u ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <DimInput label="横幅" value={toDisplay(currentWall.width, unit)} unit={unit}
                onChange={(v) => patchWall({ width: toMeters(v, unit) })} />
              <DimInput label="高さ" value={toDisplay(currentWall.height, unit)} unit={unit}
                onChange={(v) => patchWall({ height: toMeters(v, unit) })} />
            </div>
            {grossArea > 0 && (
              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">壁面積（グロス）</span>
                <span className="text-lg font-bold text-slate-900">
                  {grossArea.toFixed(2)} <span className="text-xs font-normal text-slate-500">㎡</span>
                </span>
              </div>
            )}
          </div>

          {/* Openings */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-slate-800 text-sm">開口部</h3>
              <div className="flex gap-1.5">
                <button
                  onClick={() => patchWall({ openings: [...currentWall.openings, newOpening("door")] })}
                  className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors"
                >
                  <DoorOpen size={12} /> ドア
                </button>
                <button
                  onClick={() => patchWall({ openings: [...currentWall.openings, newOpening("window")] })}
                  className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors"
                >
                  <RectangleHorizontal size={12} /> 窓
                </button>
              </div>
            </div>
            {currentWall.openings.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-2">開口部なし</p>
            ) : (
              <div className="space-y-2">
                {currentWall.openings.map((op) => (
                  <OpeningRow
                    key={op.id} opening={op} unit={unit}
                    onUpdate={(patch) => patchOpening(op.id, patch)}
                    onRemove={() => removeOpening(op.id)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Deduction method */}
          {grossArea > 0 && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
              <h3 className="font-semibold text-slate-800 text-sm mb-3">開口部控除方法</h3>
              <div className="space-y-2">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input type="radio" name="deduction" className="mt-0.5 accent-blue-600"
                    checked={currentWall.deductionMethod === "individual"}
                    onChange={() => patchWall({ deductionMethod: "individual" })} />
                  <div>
                    <p className="text-sm font-medium text-slate-800">個別に引く</p>
                    <p className="text-xs text-slate-400">各開口部の面積を直接差し引く</p>
                  </div>
                </label>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input type="radio" name="deduction" className="mt-0.5 accent-blue-600"
                    checked={currentWall.deductionMethod === "loss_rate"}
                    onChange={() => patchWall({ deductionMethod: "loss_rate" })} />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-800">ロス率で吸収</p>
                    <p className="text-xs text-slate-400 mb-1.5">壁面積にロス率（%）を乗じて算出</p>
                    {currentWall.deductionMethod === "loss_rate" && (
                      <div className="flex items-center gap-2">
                        <input
                          type="number" min={0} max={100} step={1}
                          value={currentWall.lossRate || ""}
                          onChange={(e) => patchWall({ lossRate: Number(e.target.value) })}
                          className="w-20 px-3 py-1.5 border border-slate-200 rounded-lg text-sm text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="10"
                        />
                        <span className="text-sm text-slate-500">% のロス</span>
                      </div>
                    )}
                  </div>
                </label>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  実質面積（{currentWall.deductionMethod === "individual" ? "控除後" : `ロス率 ${currentWall.lossRate}%`}）
                </span>
                <span className="text-xl font-bold text-blue-600">
                  {netArea.toFixed(2)} <span className="text-xs font-normal text-slate-500">㎡</span>
                </span>
              </div>
            </div>
          )}

          {/* Calculation summary */}
          {grossArea > 0 && (
            <div className="bg-blue-50 rounded-xl p-3 text-sm">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-xs text-blue-400 mb-0.5">グロス</p>
                  <p className="font-bold text-blue-800 text-sm">{grossArea.toFixed(2)} ㎡</p>
                </div>
                <div className="border-x border-blue-200">
                  <p className="text-xs text-blue-400 mb-0.5">開口部</p>
                  <p className="font-bold text-blue-800 text-sm">
                    {currentWall.openings.reduce((s, o) => s + o.width * o.height, 0).toFixed(2)} ㎡
                  </p>
                </div>
                <div>
                  <p className="text-xs text-blue-400 mb-0.5">実質</p>
                  <p className="font-bold text-blue-800 text-sm">{netArea.toFixed(2)} ㎡</p>
                </div>
              </div>
            </div>
          )}

          {/* Navigation buttons */}
          <div className="flex gap-2 pb-4">
            {prevDir ? (
              <button
                onClick={() => switchDirection(prevDir)}
                className="flex-1 flex items-center justify-center gap-1.5 py-3 border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 bg-white transition-colors"
              >
                <ArrowLeft size={14} /> {DIR_LABEL[prevDir]}
              </button>
            ) : (
              <button
                onClick={() => router.push(`/properties/${propertyId}/rooms`)}
                className="flex-1 flex items-center justify-center gap-1.5 py-3 border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 bg-white transition-colors"
              >
                <ArrowLeft size={14} /> 部屋一覧
              </button>
            )}
            {nextDir ? (
              <button
                onClick={() => switchDirection(nextDir)}
                className="flex-1 flex items-center justify-center gap-1.5 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors"
              >
                {DIR_LABEL[nextDir]} <ArrowRight size={14} />
              </button>
            ) : (
              <button
                onClick={handleComplete}
                className="flex-1 flex items-center justify-center gap-1.5 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-semibold transition-colors"
              >
                <CheckCircle2 size={14} />
                {nextRoom ? `次: ${nextRoom.name}` : "計測完了"}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── BOTTOM FIXED: Real-time floor plan preview ───────────────────────── */}
      <div className="shrink-0 border-t border-slate-200 bg-white shadow-[0_-4px_12px_rgba(0,0,0,0.06)]">
        <div className="max-w-xl mx-auto px-4 pt-2.5 pb-3">
          {/* Panel header */}
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
              <span className="text-[11px] font-semibold text-slate-500 tracking-wide">平面図プレビュー</span>
            </div>
            <div className="flex items-center gap-3 text-[10px] text-slate-400">
              <span className="flex items-center gap-1">
                <svg width="16" height="4" viewBox="0 0 16 4">
                  <line x1="0" y1="2" x2="16" y2="2" stroke="#3b82f6" strokeWidth="2.5" />
                </svg>
                計測済み
              </span>
              <span className="flex items-center gap-1">
                <svg width="16" height="4" viewBox="0 0 16 4">
                  <line x1="0" y1="2" x2="16" y2="2" stroke="#cbd5e1" strokeWidth="2.5" strokeDasharray="4 3" />
                </svg>
                未計測
              </span>
            </div>
          </div>

          {/* SVG container — max width 400px so height stays around 200px */}
          <div className="max-w-[400px] mx-auto">
            <FloorPlanSVG
              room={{ ...room, walls }}
              compact
              activeDir={activeDir}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Sub components ─────────────────────────────────────────────────────────────

function DimInput({
  label, value, unit, onChange,
}: { label: string; value: string; unit: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="block text-xs text-slate-500 mb-1">{label}</label>
      <div className="relative">
        <input
          type="number" inputMode="decimal" min={0} step={unit === "cm" ? 1 : 0.01}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="0"
          className="w-full pr-9 pl-3 py-2.5 border border-slate-200 rounded-xl text-sm text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 pointer-events-none">
          {unit}
        </span>
      </div>
    </div>
  );
}

function OpeningRow({
  opening, unit, onUpdate, onRemove,
}: { opening: Opening; unit: "m" | "cm"; onUpdate: (p: Partial<Opening>) => void; onRemove: () => void }) {
  const area = opening.width * opening.height;
  return (
    <div className="bg-slate-50 rounded-xl p-2.5">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          {opening.type === "door"
            ? <DoorOpen size={13} className="text-slate-500" />
            : <RectangleHorizontal size={13} className="text-slate-500" />
          }
          <input
            type="text" value={opening.label}
            onChange={(e) => onUpdate({ label: e.target.value })}
            className="text-sm font-medium text-slate-700 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-blue-400 focus:outline-none w-20"
          />
        </div>
        <div className="flex items-center gap-1.5">
          {area > 0 && <span className="text-xs text-slate-500">{area.toFixed(2)} ㎡</span>}
          <button onClick={onRemove} className="w-5 h-5 flex items-center justify-center rounded-full hover:bg-red-100">
            <X size={11} className="text-slate-400 hover:text-red-500" />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <DimInput label="幅" value={toDisplay(opening.width, unit)} unit={unit}
          onChange={(v) => onUpdate({ width: toMeters(v, unit) })} />
        <DimInput label="高さ" value={toDisplay(opening.height, unit)} unit={unit}
          onChange={(v) => onUpdate({ height: toMeters(v, unit) })} />
      </div>
    </div>
  );
}
