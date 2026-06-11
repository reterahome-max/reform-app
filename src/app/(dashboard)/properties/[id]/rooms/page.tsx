"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, CheckCircle2, Circle, Clock,
  ChevronRight, Plus, Home, Building2, Store,
} from "lucide-react";
import { getProperty } from "@/lib/firebase/firestore";
import { getRooms, createRooms } from "@/lib/firebase/rooms";
import { generateRoomsFromFloorPlan, calcRoomNetArea } from "@/lib/utils/rooms";
import { updateProperty } from "@/lib/firebase/firestore";
import type { Property, MeasurementRoom, BuildingType } from "@/types";

const BUILDING_ICONS: Record<BuildingType, React.ReactNode> = {
  house: <Home size={16} />,
  apartment: <Building2 size={16} />,
  store: <Store size={16} />,
};

const STATUS_CONFIG = {
  not_measured: { label: "未計測", icon: <Circle size={18} className="text-slate-300" />, bar: "bg-slate-200" },
  measuring:    { label: "計測中", icon: <Clock size={18} className="text-blue-500" />,   bar: "bg-blue-400" },
  completed:    { label: "完了",   icon: <CheckCircle2 size={18} className="text-green-500" />, bar: "bg-green-500" },
};

export default function RoomsPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [property, setProperty] = useState<Property | null>(null);
  const [rooms, setRooms] = useState<MeasurementRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (!id) return;
    (async () => {
      const [prop, roomList] = await Promise.all([getProperty(id), getRooms(id)]);
      setProperty(prop);
      setRooms(roomList);
      setLoading(false);
    })();
  }, [id]);

  const handleGenerate = async () => {
    if (!property) return;
    setGenerating(true);
    try {
      const templates = generateRoomsFromFloorPlan(id, property.floorPlan);
      await createRooms(id, templates);
      await updateProperty(id, { status: "surveying" });
      const freshRooms = await getRooms(id);
      setRooms(freshRooms);
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!property) {
    return <div className="text-center py-16 text-slate-500">物件が見つかりません</div>;
  }

  const completed = rooms.filter((r) => r.status === "completed").length;
  const total = rooms.length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="max-w-2xl mx-auto">
      {/* ヘッダー */}
      <div className="flex items-center gap-3 mb-6">
        <Link href={`/properties/${id}`} className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-500">
          <ArrowLeft size={20} />
        </Link>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-slate-400">{BUILDING_ICONS[property.buildingType]}</span>
            <h2 className="text-xl font-bold text-slate-900 truncate">{property.name}</h2>
          </div>
          <p className="text-sm text-slate-500">{property.floorPlan} · {property.ownerName} 様</p>
        </div>
      </div>

      {/* 進捗バー */}
      {total > 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-700">計測進捗</span>
            <span className="text-sm font-bold text-slate-900">{completed} / {total} 部屋完了</span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-green-500 rounded-full transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex gap-4 mt-3 text-xs text-slate-400">
            <span className="flex items-center gap-1"><Circle size={11} className="text-slate-300" />未計測 {rooms.filter(r => r.status === "not_measured").length}</span>
            <span className="flex items-center gap-1"><Clock size={11} className="text-blue-400" />計測中 {rooms.filter(r => r.status === "measuring").length}</span>
            <span className="flex items-center gap-1"><CheckCircle2 size={11} className="text-green-500" />完了 {completed}</span>
          </div>
        </div>
      )}

      {/* 部屋一覧 */}
      {rooms.length > 0 ? (
        <div className="space-y-2">
          {rooms.map((room, idx) => {
            const cfg = STATUS_CONFIG[room.status];
            const netArea = calcRoomNetArea(room);
            const measuredWalls = room.walls.filter(w => w.width > 0 && w.height > 0).length;

            return (
              <button
                key={room.id}
                onClick={() => router.push(`/properties/${id}/rooms/${room.id}`)}
                className="w-full bg-white rounded-xl border border-slate-100 shadow-sm hover:shadow-md hover:border-blue-200 transition-all p-4 text-left group"
              >
                <div className="flex items-center gap-3">
                  {/* 番号 */}
                  <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-500 shrink-0">
                    {idx + 1}
                  </div>

                  {/* 部屋情報 */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                        {room.name}
                      </span>
                      <span className="text-xs text-slate-400 flex items-center gap-1">
                        {cfg.icon}
                        {cfg.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      {/* 壁ドット */}
                      <div className="flex gap-1">
                        {room.walls.map((w) => (
                          <div
                            key={w.direction}
                            className={`w-2 h-2 rounded-full ${w.width > 0 && w.height > 0 ? "bg-green-400" : "bg-slate-200"}`}
                            title={w.direction}
                          />
                        ))}
                      </div>
                      <span className="text-xs text-slate-400">{measuredWalls}/4 面計測</span>
                      {netArea > 0 && (
                        <span className="text-xs text-slate-500 font-medium ml-1">
                          合計 {netArea.toFixed(2)} ㎡
                        </span>
                      )}
                    </div>
                  </div>

                  <ChevronRight size={16} className="text-slate-300 group-hover:text-blue-400 transition-colors shrink-0" />
                </div>

                {/* 壁ごとの進捗バー */}
                {room.status !== "not_measured" && (
                  <div className="mt-3 grid grid-cols-4 gap-1">
                    {room.walls.map((w) => (
                      <div key={w.direction} className="h-1 rounded-full bg-slate-100 overflow-hidden">
                        <div className={`h-full rounded-full ${w.width > 0 && w.height > 0 ? "bg-green-400" : ""} transition-all`} style={{ width: w.width > 0 && w.height > 0 ? "100%" : "0%" }} />
                      </div>
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        /* 部屋未生成 */
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-10 text-center">
          <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Plus size={28} className="text-blue-400" />
          </div>
          <p className="font-semibold text-slate-700 mb-1">部屋リストを生成</p>
          <p className="text-sm text-slate-400 mb-6">
            {property.floorPlan} の間取りに合わせて<br />部屋リストを自動生成します
          </p>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition-colors"
          >
            {generating ? "生成中..." : `${property.floorPlan} の部屋を生成する`}
          </button>
        </div>
      )}
    </div>
  );
}
