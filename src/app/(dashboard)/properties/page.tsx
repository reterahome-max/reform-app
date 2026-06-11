"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Search, Home, Building2, Store, ArrowLeft, Eye } from "lucide-react";
import { getProperties } from "@/lib/firebase/firestore";
import {
  BUILDING_TYPE_LABELS,
  PROPERTY_STATUS_LABELS,
  PROPERTY_STATUS_COLORS,
} from "@/constants";
import { useMode } from "@/hooks/useMode";
import { formatDateShort } from "@/lib/utils";
import type { Property, BuildingType, PropertyStatus } from "@/types";

const BUILDING_ICONS: Record<BuildingType, React.ReactNode> = {
  house: <Home size={22} />,
  apartment: <Building2 size={22} />,
  store: <Store size={22} />,
};

const BUILDING_ICON_COLORS: Record<BuildingType, string> = {
  house: "bg-blue-50 text-blue-500",
  apartment: "bg-purple-50 text-purple-500",
  store: "bg-orange-50 text-orange-500",
};

export default function PropertiesPage() {
  const { mode, setMode } = useMode();
  const router = useRouter();

  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [buildingFilter, setBuildingFilter] = useState<BuildingType | "">("");
  const [statusFilter, setStatusFilter] = useState<PropertyStatus | "">("");

  useEffect(() => {
    if (!mode) {
      router.replace("/mode-select");
      return;
    }
    getProperties()
      .then(setProperties)
      .finally(() => setLoading(false));
  }, [mode, router]);

  const filtered = useMemo(() => {
    return properties.filter((p) => {
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.ownerName.toLowerCase().includes(q);
      const matchBuilding = !buildingFilter || p.buildingType === buildingFilter;
      const matchStatus = !statusFilter || p.status === statusFilter;
      return matchSearch && matchBuilding && matchStatus;
    });
  }, [properties, search, buildingFilter, statusFilter]);

  const isCustomerMode = mode === "customer";

  return (
    <div>
      {/* ヘッダー */}
      <div className="flex items-center justify-between mb-6 gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <h2 className="text-xl md:text-2xl font-bold text-slate-900 shrink-0">物件一覧</h2>
          {isCustomerMode && (
            <span className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-100 text-emerald-700 text-xs font-medium rounded-full">
              <Eye size={12} />
              お客様提示モード
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { setMode(null); router.push("/mode-select"); }}
            className="flex items-center gap-1.5 px-3 py-2 text-sm text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <ArrowLeft size={15} />
            モード切替
          </button>
          {!isCustomerMode && (
            <Link
              href="/properties/new"
              data-tour="new-property-btn"
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-3 py-2.5 rounded-lg text-sm font-medium transition-colors min-h-[44px]"
            >
              <Plus size={16} />
              <span className="hidden sm:inline">新規物件作成</span><span className="sm:hidden">新規作成</span>
            </Link>
          )}
        </div>
      </div>

      {/* 検索・フィルター */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="flex-1 relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder="物件名・施主名で検索..."
            className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="px-3 py-2.5 border border-slate-200 rounded-lg bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={buildingFilter}
          onChange={(e) => setBuildingFilter(e.target.value as BuildingType | "")}
        >
          <option value="">建物種別: すべて</option>
          <option value="house">戸建て</option>
          <option value="apartment">集合住宅</option>
          <option value="store">店舗・事務所</option>
        </select>
        <select
          className="px-3 py-2.5 border border-slate-200 rounded-lg bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as PropertyStatus | "")}
        >
          <option value="">状態: すべて</option>
          <option value="draft">下書き</option>
          <option value="surveying">調査中</option>
          <option value="estimated">見積済み</option>
          <option value="contracted">受注済み</option>
          <option value="cancelled">キャンセル</option>
        </select>
      </div>

      {/* ローディング */}
      {loading && (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      )}

      {/* 物件グリッド */}
      {!loading && filtered.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>
      )}

      {/* 空状態 */}
      {!loading && filtered.length === 0 && (
        <div className="bg-white rounded-xl border border-dashed border-slate-200 py-16 text-center">
          <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Home size={28} className="text-slate-400" />
          </div>
          {properties.length === 0 ? (
            <>
              <p className="text-slate-600 font-medium">物件がまだ登録されていません</p>
              {!isCustomerMode && (
                <Link
                  href="/properties/new"
                  className="inline-flex items-center gap-2 mt-4 text-sm text-blue-600 hover:underline"
                >
                  <Plus size={14} />
                  最初の物件を作成する
                </Link>
              )}
            </>
          ) : (
            <p className="text-slate-500 text-sm">検索条件に一致する物件がありません</p>
          )}
        </div>
      )}
    </div>
  );
}

function PropertyCard({ property }: { property: Property }) {
  const statusColor = PROPERTY_STATUS_COLORS[property.status];
  const iconColor = BUILDING_ICON_COLORS[property.buildingType];

  return (
    <Link href={`/properties/${property.id}`}>
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200 p-5 cursor-pointer group">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconColor}`}>
              {BUILDING_ICONS[property.buildingType]}
            </div>
            <div className="min-w-0">
              <h3 className="font-semibold text-slate-900 truncate group-hover:text-blue-600 transition-colors">
                {property.name}
              </h3>
              <p className="text-sm text-slate-500 truncate">{property.ownerName} 様</p>
            </div>
          </div>
          <span className={`shrink-0 px-2.5 py-1 text-xs font-medium rounded-full ${statusColor}`}>
            {PROPERTY_STATUS_LABELS[property.status]}
          </span>
        </div>

        <div className="mt-4 flex items-center gap-3 text-xs text-slate-400">
          <span className="px-2 py-0.5 bg-slate-50 rounded-md font-medium text-slate-600">
            {BUILDING_TYPE_LABELS[property.buildingType]}
          </span>
          <span className="px-2 py-0.5 bg-slate-50 rounded-md font-medium text-slate-600">
            {property.floorPlan}
          </span>
          <span className="ml-auto">{formatDateShort(property.createdAt)}</span>
        </div>
      </div>
    </Link>
  );
}
