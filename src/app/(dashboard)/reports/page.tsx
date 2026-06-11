"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3, Building2, ChevronRight, ClipboardCheck,
  FileText, Home, Store, TrendingUp,
} from "lucide-react";
import { getProperties } from "@/lib/firebase/firestore";
import { getEstimates } from "@/lib/firebase/firestore";
import { formatCurrency, formatDateShort } from "@/lib/utils";
import { PROPERTY_STATUS_LABELS, PROPERTY_STATUS_COLORS } from "@/constants";
import type { Estimate, Property } from "@/types";

export default function ReportsPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [estimates,  setEstimates]  = useState<Estimate[]>([]);
  const [loading, setLoading]       = useState(true);

  useEffect(() => {
    Promise.all([getProperties(), getEstimates()]).then(([props, ests]) => {
      setProperties(props);
      setEstimates(ests);
      setLoading(false);
    });
  }, []);

  const totalProps     = properties.length;
  const surveying      = properties.filter((p) => p.status === "surveying").length;
  const estimated      = properties.filter((p) => p.status === "estimated").length;
  const contracted     = properties.filter((p) => p.status === "contracted").length;
  const estimatedAmt   = estimates.reduce((s, e) => s + e.total, 0);
  const contractedAmt  = estimates.filter((e) => e.status === "approved").reduce((s, e) => s + e.total, 0);
  const pendingAmt     = estimates.filter((e) => e.status === "sent").reduce((s, e) => s + e.total, 0);

  const statusCounts: Array<{ status: Property["status"]; count: number }> = [
    { status: "draft",      count: properties.filter((p) => p.status === "draft").length },
    { status: "surveying",  count: surveying },
    { status: "estimated",  count: estimated },
    { status: "contracted", count: contracted },
    { status: "cancelled",  count: properties.filter((p) => p.status === "cancelled").length },
  ];
  const maxCount = Math.max(...statusCounts.map((s) => s.count), 1);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl md:text-2xl font-bold text-slate-900">レポート</h2>

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <KpiCard
          icon={<Home size={20} />}
          iconBg="bg-blue-100 text-blue-600"
          label="総物件数"
          value={`${totalProps} 件`}
          sub={`調査中 ${surveying} 件`}
        />
        <KpiCard
          icon={<ClipboardCheck size={20} />}
          iconBg="bg-green-100 text-green-600"
          label="受注物件"
          value={`${contracted} 件`}
          sub={formatCurrency(contractedAmt)}
          subColor="text-green-600"
        />
        <KpiCard
          icon={<FileText size={20} />}
          iconBg="bg-yellow-100 text-yellow-600"
          label="見積書総額"
          value={formatCurrency(estimatedAmt)}
          sub={`${estimates.length} 件`}
        />
        <KpiCard
          icon={<TrendingUp size={20} />}
          iconBg="bg-purple-100 text-purple-600"
          label="承認待ち金額"
          value={formatCurrency(pendingAmt)}
          sub={`${estimates.filter((e) => e.status === "sent").length} 件`}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        {/* Property status breakdown */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <BarChart3 size={18} className="text-slate-500" /> 物件ステータス
          </h3>
          <div className="space-y-3">
            {statusCounts.map(({ status, count }) => (
              <div key={status}>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${PROPERTY_STATUS_COLORS[status]}`}>
                    {PROPERTY_STATUS_LABELS[status]}
                  </span>
                  <span className="font-medium text-slate-700">{count} 件</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full transition-all duration-700"
                    style={{ width: `${(count / maxCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          {totalProps === 0 && (
            <p className="text-center text-sm text-slate-400 py-4">物件データがありません</p>
          )}
        </div>

        {/* Recent estimates */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-900 flex items-center gap-2">
              <FileText size={18} className="text-slate-500" /> 最近の見積書
            </h3>
            <Link href="/estimates" className="text-xs text-blue-600 hover:underline">すべて表示</Link>
          </div>
          {estimates.length === 0 ? (
            <p className="text-center text-sm text-slate-400 py-6">見積書がまだありません</p>
          ) : (
            <div className="space-y-2">
              {estimates.slice(0, 5).map((e) => (
                <Link
                  key={e.id}
                  href={`/estimates/${e.id}`}
                  className="flex items-center gap-3 p-3 hover:bg-slate-50 rounded-xl transition-colors group"
                >
                  <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center shrink-0">
                    <FileText size={14} className="text-blue-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate group-hover:text-blue-600">
                      {e.customerName} 様
                    </p>
                    <p className="text-xs text-slate-400">{formatDateShort(e.issueDate)}</p>
                  </div>
                  <span className="text-sm font-semibold text-slate-700 shrink-0">
                    {formatCurrency(e.total)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent properties */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2">
            <Home size={18} className="text-slate-500" /> 最近の物件
          </h3>
          <Link href="/properties" className="text-xs text-blue-600 hover:underline">すべて表示</Link>
        </div>
        {properties.length === 0 ? (
          <p className="text-center text-sm text-slate-400 py-6">物件がまだ登録されていません</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="text-left font-medium text-slate-500 pb-2 pr-4">物件名</th>
                  <th className="text-left font-medium text-slate-500 pb-2 pr-4">施主</th>
                  <th className="text-left font-medium text-slate-500 pb-2 pr-4">種別</th>
                  <th className="text-left font-medium text-slate-500 pb-2 pr-4">ステータス</th>
                  <th className="text-left font-medium text-slate-500 pb-2">登録日</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {properties.slice(0, 8).map((p) => {
                  const BIcon = p.buildingType === "house" ? Home : p.buildingType === "apartment" ? Building2 : Store;
                  return (
                    <tr key={p.id} className="group">
                      <td className="py-3 pr-4">
                        <Link
                          href={`/properties/${p.id}`}
                          className="font-medium text-slate-900 group-hover:text-blue-600 transition-colors"
                        >
                          {p.name}
                        </Link>
                      </td>
                      <td className="py-3 pr-4 text-slate-600">{p.ownerName} 様</td>
                      <td className="py-3 pr-4">
                        <span className="flex items-center gap-1.5 text-slate-500">
                          <BIcon size={13} /> {p.floorPlan}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${PROPERTY_STATUS_COLORS[p.status]}`}>
                          {PROPERTY_STATUS_LABELS[p.status]}
                        </span>
                      </td>
                      <td className="py-3 text-slate-400 text-xs">{formatDateShort(p.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function KpiCard({
  icon, iconBg, label, value, sub, subColor = "text-slate-400",
}: {
  icon: React.ReactNode;
  iconBg: string;
  label: string;
  value: string;
  sub: string;
  subColor?: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${iconBg}`}>
        {icon}
      </div>
      <p className="text-xs text-slate-400 mb-1">{label}</p>
      <p className="text-2xl font-bold text-slate-900">{value}</p>
      <p className={`text-xs mt-1 ${subColor}`}>{sub}</p>
    </div>
  );
}
