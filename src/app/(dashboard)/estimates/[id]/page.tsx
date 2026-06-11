"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, Building2, Calendar, CheckCircle2, ChevronRight,
  Download, FileSpreadsheet, FileText, Home, Printer,
  Send, Store, Wrench, XCircle,
} from "lucide-react";
import { getEstimate, updateEstimate, getProperty } from "@/lib/firebase/firestore";
import { getSettings } from "@/lib/firebase/settings";
import { formatCurrency, formatDate, formatDateShort } from "@/lib/utils";
import { printEstimate } from "@/lib/utils/pdf";
import { downloadEstimateExcel } from "@/lib/utils/excel";
import { WORK_TYPE_LABELS } from "@/constants";
import type { Estimate, EstimateStatus, Property } from "@/types";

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

export default function EstimateDetailPage() {
  const { id }   = useParams<{ id: string }>();
  const router   = useRouter();
  const [estimate, setEstimate]     = useState<Estimate | null>(null);
  const [property, setProperty]     = useState<Property | null>(null);
  const [loading, setLoading]       = useState(true);
  const [updating, setUpdating]     = useState(false);
  const [exporting, setExporting]   = useState(false);

  useEffect(() => {
    if (!id) return;
    getEstimate(id).then(async (est) => {
      setEstimate(est);
      if (est?.propertyId) {
        setProperty(await getProperty(est.propertyId));
      }
      setLoading(false);
    });
  }, [id]);

  const handlePrint = async () => {
    if (!estimate) return;
    setExporting(true);
    const company = await getSettings();
    printEstimate(estimate, company);
    setExporting(false);
  };

  const handleExcel = async () => {
    if (!estimate) return;
    setExporting(true);
    try {
      const company = await getSettings();
      await downloadEstimateExcel(estimate, company);
    } finally {
      setExporting(false);
    }
  };

  const changeStatus = async (status: EstimateStatus) => {
    if (!estimate) return;
    setUpdating(true);
    await updateEstimate(id, { status });
    setEstimate((prev) => prev ? { ...prev, status } : prev);
    setUpdating(false);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }
  if (!estimate) {
    return (
      <div className="text-center py-16 text-slate-500">
        見積書が見つかりません
        <br />
        <Link href="/estimates" className="text-blue-600 hover:underline text-sm">一覧に戻る</Link>
      </div>
    );
  }

  const PropertyIcon =
    property?.buildingType === "house"     ? Home :
    property?.buildingType === "apartment" ? Building2 : Store;

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <Link href="/estimates" className="p-2 hover:bg-slate-100 rounded-lg text-slate-500">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-sm font-semibold text-slate-500">
                {estimate.estimateNumber}
              </span>
              <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${STATUS_COLORS[estimate.status]}`}>
                {STATUS_LABELS[estimate.status]}
              </span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mt-0.5">見積書詳細</h2>
          </div>
        </div>
        {/* Export actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handlePrint}
            disabled={exporting}
            className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            <Printer size={14} /> 印刷/PDF
          </button>
          <button
            onClick={handleExcel}
            disabled={exporting}
            className="flex items-center gap-1.5 px-3 py-2 border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 rounded-xl text-sm font-medium text-emerald-700 transition-colors disabled:opacity-50"
          >
            <FileSpreadsheet size={14} /> Excel
          </button>
        </div>
      </div>

      {/* Property link */}
      {property && (
        <Link
          href={`/properties/${property.id}`}
          className="flex items-center gap-3 mb-5 p-4 bg-blue-50 hover:bg-blue-100 rounded-xl border border-blue-100 transition-colors group"
        >
          <div className="w-9 h-9 bg-blue-100 rounded-lg flex items-center justify-center shrink-0">
            <PropertyIcon size={18} className="text-blue-600" />
          </div>
          <div className="min-w-0">
            <p className="font-medium text-blue-800 group-hover:text-blue-900 truncate">{property.name}</p>
            <p className="text-xs text-blue-500">{property.floorPlan} · {property.buildingType === "house" ? "戸建て" : property.buildingType === "apartment" ? "集合住宅" : "店舗"}</p>
          </div>
          <ChevronRight size={14} className="text-blue-400 ml-auto shrink-0" />
        </Link>
      )}

      {/* Main estimate card */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden mb-5">
        {/* Top accent */}
        <div className="h-1.5 bg-gradient-to-r from-blue-500 to-blue-700" />

        <div className="p-6 pb-5">
          {/* Company + customer header */}
          <div className="flex items-start justify-between gap-6 mb-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Wrench size={18} className="text-blue-600" />
                <span className="font-bold text-blue-600 text-lg">ReformPro</span>
              </div>
              <p className="text-xs text-slate-400">現地調査・自動見積システム</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-slate-500 font-medium">見積書</p>
              <p className="font-mono text-xs text-slate-400 mt-0.5">{estimate.estimateNumber}</p>
              <div className="flex items-center gap-1.5 justify-end mt-2 text-xs text-slate-500">
                <Calendar size={12} />
                <span>発行: {formatDateShort(estimate.issueDate)}</span>
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                有効期限: {formatDateShort(estimate.expiryDate)}
              </div>
            </div>
          </div>

          {/* Customer */}
          <div className="bg-slate-50 rounded-xl p-4 mb-6">
            <p className="text-xs text-slate-400 mb-1">お客様</p>
            <p className="font-bold text-slate-900 text-lg">{estimate.customerName} 様</p>
            {estimate.customerAddress && (
              <p className="text-sm text-slate-600 mt-1">{estimate.customerAddress}</p>
            )}
          </div>

          {/* Line items */}
          <h3 className="font-semibold text-slate-800 mb-3">工事明細</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="text-left font-medium text-slate-500 pb-2 pr-4">工事内容</th>
                  <th className="text-center font-medium text-slate-500 pb-2 px-2 whitespace-nowrap">種別</th>
                  <th className="text-right font-medium text-slate-500 pb-2 px-2 whitespace-nowrap">単位</th>
                  <th className="text-right font-medium text-slate-500 pb-2 px-2 whitespace-nowrap">数量</th>
                  <th className="text-right font-medium text-slate-500 pb-2 px-2 whitespace-nowrap">単価</th>
                  <th className="text-right font-medium text-slate-500 pb-2 pl-4 whitespace-nowrap">金額</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {estimate.lineItems.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-4 text-slate-900">{item.description}</td>
                    <td className="py-2.5 px-2 text-center">
                      <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full whitespace-nowrap">
                        {WORK_TYPE_LABELS[item.workType]}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-right text-slate-600">{item.unit}</td>
                    <td className="py-2.5 px-2 text-right text-slate-700">{item.quantity}</td>
                    <td className="py-2.5 px-2 text-right text-slate-700">{formatCurrency(item.unitPrice)}</td>
                    <td className="py-2.5 pl-4 text-right font-medium text-slate-900">{formatCurrency(item.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="mt-5 pt-4 border-t border-slate-100">
            <div className="max-w-xs ml-auto space-y-2">
              <div className="flex justify-between text-sm text-slate-600">
                <span>小計</span>
                <span>{formatCurrency(estimate.subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm text-slate-600">
                <span>消費税（10%）</span>
                <span>{formatCurrency(estimate.taxAmount)}</span>
              </div>
              <div className="flex justify-between font-bold text-base border-t border-slate-100 pt-2.5">
                <span className="text-slate-900">合計（税込）</span>
                <span className="text-blue-600 text-xl">{formatCurrency(estimate.total)}</span>
              </div>
            </div>
          </div>

          {/* Notes */}
          {estimate.notes && (
            <div className="mt-5 pt-4 border-t border-slate-100">
              <p className="text-xs text-slate-400 mb-1">備考</p>
              <p className="text-sm text-slate-700 whitespace-pre-wrap">{estimate.notes}</p>
            </div>
          )}

          {/* Terms */}
          <div className="mt-5 pt-4 border-t border-slate-100">
            <p className="text-xs text-slate-400 mb-2">取引条件</p>
            <p className="text-xs text-slate-500 whitespace-pre-line leading-relaxed">{estimate.terms}</p>
          </div>
        </div>
      </div>

      {/* Status actions */}
      {estimate.status === "draft" && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-5">
          <p className="text-sm font-semibold text-slate-700 mb-3">ステータスを更新</p>
          <div className="flex gap-3">
            <button
              onClick={() => changeStatus("sent")}
              disabled={updating}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-sm font-medium transition-colors"
            >
              <Send size={14} /> 送付済みにする
            </button>
          </div>
        </div>
      )}
      {estimate.status === "sent" && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-5">
          <p className="text-sm font-semibold text-slate-700 mb-3">承認・却下</p>
          <div className="flex gap-3">
            <button
              onClick={() => changeStatus("approved")}
              disabled={updating}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white rounded-xl text-sm font-medium transition-colors"
            >
              <CheckCircle2 size={14} /> 承認
            </button>
            <button
              onClick={() => changeStatus("rejected")}
              disabled={updating}
              className="flex items-center gap-2 px-4 py-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-xl text-sm font-medium transition-colors"
            >
              <XCircle size={14} /> 却下
            </button>
          </div>
        </div>
      )}

      <div className="pb-8">
        <Link
          href="/estimates"
          className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700"
        >
          <ArrowLeft size={14} /> 見積一覧に戻る
        </Link>
      </div>
    </div>
  );
}
