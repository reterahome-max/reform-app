"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, Home, Building2, Store, MapPin, User, Calendar,
  Camera, ClipboardList, ChevronRight, FileText, Plus,
} from "lucide-react";
import { getProperty } from "@/lib/firebase/firestore";
import { getRooms } from "@/lib/firebase/rooms";
import {
  BUILDING_TYPE_LABELS, PROPERTY_STATUS_LABELS, PROPERTY_STATUS_COLORS,
} from "@/constants";
import { formatDate } from "@/lib/utils";
import type { Property, BuildingType, MeasurementRoom } from "@/types";

const BUILDING_ICONS: Record<BuildingType, React.ReactNode> = {
  house: <Home size={24} />,
  apartment: <Building2 size={24} />,
  store: <Store size={24} />,
};
const BUILDING_ICON_COLORS: Record<BuildingType, string> = {
  house: "bg-blue-100 text-blue-600",
  apartment: "bg-purple-100 text-purple-600",
  store: "bg-orange-100 text-orange-600",
};

export default function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [property, setProperty] = useState<Property | null>(null);
  const [rooms, setRooms] = useState<MeasurementRoom[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    Promise.all([getProperty(id), getRooms(id)]).then(([prop, roomList]) => {
      setProperty(prop);
      setRooms(roomList);
      setLoading(false);
    });
  }, [id]);

  if (loading) {
    return <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>;
  }
  if (!property) {
    return <div className="text-center py-16 text-slate-500">物件が見つかりません<br /><Link href="/properties" className="text-blue-600 hover:underline text-sm">一覧に戻る</Link></div>;
  }

  const statusColor = PROPERTY_STATUS_COLORS[property.status];
  const completed = rooms.filter((r) => r.status === "completed").length;
  const pct = rooms.length > 0 ? Math.round((completed / rooms.length) * 100) : 0;

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* ヘッダー */}
      <div className="flex items-center gap-3">
        <Link href="/properties" className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-500">
          <ArrowLeft size={20} />
        </Link>
        <h2 className="text-2xl font-bold text-slate-900">物件詳細</h2>
      </div>

      {/* 基本情報カード */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <div className="flex items-start gap-4">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${BUILDING_ICON_COLORS[property.buildingType]}`}>
            {BUILDING_ICONS[property.buildingType]}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xl font-bold text-slate-900">{property.name}</h3>
              <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${statusColor}`}>
                {PROPERTY_STATUS_LABELS[property.status]}
              </span>
            </div>
            <p className="text-slate-500 mt-1">{property.ownerName} 様</p>
          </div>
        </div>

        <hr className="my-4 border-slate-100" />

        <dl className="grid grid-cols-2 gap-4 text-sm">
          <div><dt className="text-slate-400 mb-1">建物種別</dt><dd className="font-medium text-slate-900">{BUILDING_TYPE_LABELS[property.buildingType]}</dd></div>
          <div><dt className="text-slate-400 mb-1">間取り</dt><dd className="font-medium text-slate-900">{property.floorPlan}</dd></div>
          {property.address && (
            <div className="col-span-2">
              <dt className="flex items-center gap-1 text-slate-400 mb-1"><MapPin size={13} /> 住所</dt>
              <dd className="font-medium text-slate-900">{property.address}</dd>
            </div>
          )}
          <div>
            <dt className="flex items-center gap-1 text-slate-400 mb-1"><User size={13} /> 担当者</dt>
            <dd className="font-medium text-slate-900">{property.staffName || "—"}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 text-slate-400 mb-1"><Calendar size={13} /> 登録日</dt>
            <dd className="font-medium text-slate-900">{formatDate(property.createdAt)}</dd>
          </div>
        </dl>
      </div>

      {/* 計測セクション */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ClipboardList size={18} className="text-slate-600" />
            <h3 className="font-semibold text-slate-900">現地計測</h3>
          </div>
          <Link
            href={`/properties/${id}/rooms`}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium transition-colors"
          >
            {rooms.length === 0 ? "計測を開始" : "計測を続ける"}
            <ChevronRight size={14} />
          </Link>
        </div>

        {rooms.length > 0 ? (
          <>
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-slate-500">{completed} / {rooms.length} 部屋完了</span>
              <span className="font-semibold text-slate-700">{pct}%</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-green-500 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {rooms.slice(0, 4).map((r) => (
                <Link
                  key={r.id}
                  href={`/properties/${id}/rooms/${r.id}`}
                  className="flex items-center gap-2 p-2.5 bg-slate-50 hover:bg-slate-100 rounded-lg text-sm transition-colors"
                >
                  <span className={`w-2 h-2 rounded-full shrink-0 ${r.status === "completed" ? "bg-green-400" : r.status === "measuring" ? "bg-blue-400" : "bg-slate-200"}`} />
                  <span className="truncate text-slate-700">{r.name}</span>
                </Link>
              ))}
              {rooms.length > 4 && (
                <Link href={`/properties/${id}/rooms`} className="flex items-center justify-center p-2.5 bg-slate-50 hover:bg-slate-100 rounded-lg text-sm text-slate-500 transition-colors">
                  他 {rooms.length - 4} 部屋 →
                </Link>
              )}
            </div>
          </>
        ) : (
          <p className="text-sm text-slate-400">計測はまだ開始されていません</p>
        )}
      </div>
      {/* 写真セクション */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Camera size={18} className="text-slate-600" />
            <h3 className="font-semibold text-slate-900">施工前後写真</h3>
          </div>
          <Link
            href={`/properties/${id}/photos`}
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl text-sm font-medium transition-colors border border-slate-200"
          >
            写真を管理 <ChevronRight size={14} />
          </Link>
        </div>
      </div>

      {/* 見積セクション */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <FileText size={18} className="text-slate-600" />
            <h3 className="font-semibold text-slate-900">見積書</h3>
          </div>
          {!property.estimateId && (
            <Link
              href={`/estimates/new?propertyId=${id}`}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-sm font-medium transition-colors border border-blue-100"
            >
              <Plus size={14} /> 見積書を作成
            </Link>
          )}
        </div>
        {property.estimateId ? (
          <Link
            href={`/estimates/${property.estimateId}`}
            className="flex items-center gap-3 p-3 bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors group"
          >
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
              <FileText size={15} className="text-blue-600" />
            </div>
            <span className="text-sm font-medium text-blue-700 group-hover:text-blue-900 flex-1">
              見積書を表示
            </span>
            <ChevronRight size={14} className="text-blue-400" />
          </Link>
        ) : (
          <p className="text-sm text-slate-400">
            {rooms.length === 0 ? "計測後に見積書を作成できます" : "見積書がまだ作成されていません"}
          </p>
        )}
      </div>
    </div>
  );
}
