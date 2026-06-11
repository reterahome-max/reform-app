"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, FileText, Plus, Search, X } from "lucide-react";
import { getEstimates, getProperties } from "@/lib/firebase/firestore";
import { formatCurrency, formatDateShort } from "@/lib/utils";
import type { Estimate, EstimateStatus } from "@/types";

const STATUS_LABELS: Record<EstimateStatus, string> = {
  draft: "下書き", sent: "送付済み", approved: "承認済み",
  rejected: "却下", expired: "期限切れ",
};
const STATUS_COLORS: Record<EstimateStatus, string> = {
  draft:    "text-slate-600 bg-slate-100",
  sent:     "text-blue-600 bg-blue-100",
  approved: "text-green-700 bg-green-100",
  rejected: "text-red-600 bg-red-100",
  expired:  "text-orange-600 bg-orange-100",
};

const TABS: Array<{ value: EstimateStatus | ""; label: string }> = [
  { value: "",         label: "すべて" },
  { value: "draft",    label: "下書き" },
  { value: "sent",     label: "送付済み" },
  { value: "approved", label: "承認済み" },
  { value: "rejected", label: "却下" },
];

export default function EstimatesPage() {
  const [estimates, setEstimates]     = useState<Estimate[]>([]);
  const [loading, setLoading]         = useState(true);
  const [statusFilter, setStatusFilter] = useState<EstimateStatus | "">("");
  const [showPicker, setShowPicker]   = useState(false);
  const [properties, setProperties]   = useState<{ id: string; name: string; ownerName: string }[]>([]);
  const [pickerSearch, setPickerSearch] = useState("");

  useEffect(() => {
    getEstimates().then(setEstimates).finally(() => setLoading(false));
  }, []);

  const openPicker = async () => {
    const props = await getProperties();
    setProperties(props.map((p) => ({ id: p.id, name: p.name, ownerName: p.ownerName })));
    setPickerSearch("");
    setShowPicker(true);
  };

  const filtered = estimates.filter((e) => !statusFilter || e.status === statusFilter);
  const pickerFiltered = properties.filter(
    (p) => !pickerSearch || p.name.toLowerCase().includes(pickerSearch.toLowerCase()) || p.ownerName.toLowerCase().includes(pickerSearch.toLowerCase())
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-6 gap-3">
        <h2 className="text-xl md:text-2xl font-bold text-slate-900 shrink-0">見積管理</h2>
        <button
          onClick={openPicker}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors min-h-[44px] shrink-0"
        >
          <Plus size={16} /> <span className="hidden sm:inline">新規見積作成</span><span className="sm:hidden">新規作成</span>
        </button>
      </div>

      {/* Status tabs */}
      <div className="flex gap-1 mb-6 p-1 bg-slate-100 rounded-xl overflow-x-auto flex-nowrap scrollbar-none">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setStatusFilter(tab.value)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              statusFilter === tab.value
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {tab.label}
            {tab.value === "" && estimates.length > 0 && (
              <span className="ml-1.5 text-xs text-slate-400">({estimates.length})</span>
            )}
          </button>
        ))}
      </div>

      {loading && (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="bg-white rounded-xl border border-dashed border-slate-200 py-16 text-center">
          <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <FileText size={26} className="text-slate-400" />
          </div>
          <p className="text-slate-600 font-medium">
            {estimates.length === 0 ? "見積書がまだありません" : "条件に一致する見積書がありません"}
          </p>
          {estimates.length === 0 && (
            <button
              onClick={openPicker}
              className="inline-flex items-center gap-2 mt-4 text-sm text-blue-600 hover:underline"
            >
              <Plus size={14} /> 最初の見積書を作成する
            </button>
          )}
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <div className="space-y-2">
          {filtered.map((estimate) => (
            <Link
              key={estimate.id}
              href={`/estimates/${estimate.id}`}
              className="flex items-center gap-4 bg-white rounded-xl border border-slate-100 shadow-sm hover:shadow-md hover:border-blue-200 transition-all p-5 group"
            >
              <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center shrink-0">
                <FileText size={18} className="text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-sm font-medium text-slate-500">
                    {estimate.estimateNumber}
                  </span>
                  <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${STATUS_COLORS[estimate.status]}`}>
                    {STATUS_LABELS[estimate.status]}
                  </span>
                </div>
                <p className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors truncate mt-0.5">
                  {estimate.customerName} 様
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  発行: {formatDateShort(estimate.issueDate)} ／ 有効期限: {formatDateShort(estimate.expiryDate)}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-lg font-bold text-slate-900">{formatCurrency(estimate.total)}</p>
                <p className="text-xs text-slate-400 mt-0.5">税込</p>
              </div>
              <ChevronRight size={16} className="text-slate-300 group-hover:text-blue-400 transition-colors shrink-0" />
            </Link>
          ))}
        </div>
      )}

      {/* Property picker modal */}
      {showPicker && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setShowPicker(false); }}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md border border-slate-100 flex flex-col max-h-[80vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
              <h3 className="font-bold text-slate-900">見積作成する物件を選択</h3>
              <button onClick={() => setShowPicker(false)} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg">
                <X size={16} />
              </button>
            </div>
            <div className="px-4 pt-3 shrink-0">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="物件名・施主名で検索..."
                  className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                />
              </div>
            </div>
            <div className="overflow-y-auto flex-1 p-4 space-y-2">
              {pickerFiltered.length === 0 && (
                <p className="text-center text-sm text-slate-400 py-8">物件が見つかりません</p>
              )}
              {pickerFiltered.map((p) => (
                <Link
                  key={p.id}
                  href={`/estimates/new?propertyId=${p.id}`}
                  onClick={() => setShowPicker(false)}
                  className="flex items-center justify-between p-3 hover:bg-blue-50 rounded-xl border border-transparent hover:border-blue-200 transition-all group"
                >
                  <div>
                    <p className="font-medium text-slate-900 group-hover:text-blue-700 text-sm">{p.name}</p>
                    <p className="text-xs text-slate-400">{p.ownerName} 様</p>
                  </div>
                  <ChevronRight size={14} className="text-slate-300 group-hover:text-blue-400" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
