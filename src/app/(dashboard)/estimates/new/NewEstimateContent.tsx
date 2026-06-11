"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Plus, Trash2, ChevronRight } from "lucide-react";
import {
  getProperty, getProperties, createEstimate, generateEstimateNumber, updateProperty,
} from "@/lib/firebase/firestore";
import { getRooms } from "@/lib/firebase/rooms";
import { calcWallNetArea } from "@/lib/utils/rooms";
import { formatCurrency, addDays } from "@/lib/utils";
import { DEFAULT_UNIT_PRICES, ESTIMATE_TERMS, ESTIMATE_VALIDITY_DAYS, WORK_TYPE_LABELS } from "@/constants";
import { calculateEstimateTotals } from "@/hooks/useEstimate";
import type {
  Property, MeasurementRoom, EstimateLineItem, WorkType, RoomType,
  MeasurementRoomCategory, Direction,
} from "@/types";

const DIR_LABEL: Record<Direction, string> = {
  north: "北面", east: "東面", south: "南面", west: "西面",
};

const CAT_TO_ROOM_TYPE: Record<MeasurementRoomCategory, RoomType> = {
  LDK: "living", LD: "living", DK: "kitchen", K: "kitchen",
  one_room: "living", bedroom: "bedroom", washroom: "bathroom",
  bathroom: "bathroom", toilet: "toilet", entrance: "entrance",
  corridor: "corridor", storage: "other", other: "other",
};

const UNITS = ["㎡", "m", "箇所", "式", "枚", "個"];

function genFromRooms(rooms: MeasurementRoom[]): EstimateLineItem[] {
  const defaultUP = DEFAULT_UNIT_PRICES.find((p) => p.id === "1")?.unitPrice ?? 2500;
  const items: EstimateLineItem[] = [];
  for (const room of rooms) {
    for (const wall of room.walls) {
      const net = Math.round(calcWallNetArea(wall) * 100) / 100;
      if (net <= 0) continue;
      items.push({
        id: crypto.randomUUID(),
        surveyItemId: "",
        description: `${room.name} ${DIR_LABEL[wall.direction]} 壁クロス張り替え`,
        workType: "wall_painting",
        roomType: CAT_TO_ROOM_TYPE[room.category],
        unit: "㎡",
        quantity: net,
        unitPrice: defaultUP,
        amount: net * defaultUP,
        notes: "",
      });
    }
  }
  return items;
}

export default function NewEstimateContent() {
  const searchParams = useSearchParams();
  const router       = useRouter();
  const initPropertyId = searchParams.get("propertyId") ?? "";

  const [propertyId, setPropertyId]   = useState(initPropertyId);
  const [property, setProperty]       = useState<Property | null>(null);
  const [allProps, setAllProps]       = useState<Property[]>([]);
  const [lineItems, setLineItems]     = useState<EstimateLineItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [notes, setNotes]             = useState("");
  const [loading, setLoading]         = useState(true);
  const [submitting, setSubmitting]   = useState(false);
  const [error, setError]             = useState("");

  const today   = new Date();
  const expiry  = addDays(today, ESTIMATE_VALIDITY_DAYS);

  // Load properties list when no propertyId
  useEffect(() => {
    if (!propertyId) {
      getProperties().then(setAllProps).finally(() => setLoading(false));
    }
  }, [propertyId]);

  // Load selected property + rooms
  useEffect(() => {
    if (!propertyId) return;
    setLoading(true);
    Promise.all([getProperty(propertyId), getRooms(propertyId)]).then(([prop, rooms]) => {
      setProperty(prop);
      if (prop) {
        setCustomerName(prop.ownerName);
        setCustomerAddress(prop.address);
      }
      setLineItems(genFromRooms(rooms));
      setLoading(false);
    });
  }, [propertyId]);

  const { subtotal, taxAmount, total } = calculateEstimateTotals(lineItems);

  const updateItem = (id: string, patch: Partial<EstimateLineItem>) => {
    setLineItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const updated = { ...item, ...patch };
        // Recalculate amount when quantity or unitPrice changes
        if ("quantity" in patch || "unitPrice" in patch) {
          updated.amount = updated.quantity * updated.unitPrice;
        }
        return updated;
      })
    );
  };

  const removeItem = (id: string) => setLineItems((prev) => prev.filter((i) => i.id !== id));

  const addItem = () => {
    setLineItems((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(), surveyItemId: "",
        description: "", workType: "wall_painting",
        roomType: "other", unit: "㎡",
        quantity: 1, unitPrice: 0, amount: 0, notes: "",
      },
    ]);
  };

  const handleSubmit = async () => {
    if (!property || lineItems.length === 0) {
      setError("工事項目を1つ以上追加してください");
      return;
    }
    if (!customerName.trim()) {
      setError("お客様名を入力してください");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const estimateNumber = await generateEstimateNumber();
      const id = await createEstimate({
        propertyId: property.id,
        surveyId: property.surveyId ?? "",
        customerId: "",
        customerName,
        customerAddress,
        staffId: property.staffId,
        staffName: property.staffName,
        estimateNumber,
        issueDate: today,
        expiryDate: expiry,
        status: "draft",
        lineItems,
        subtotal,
        taxRate: 0.1,
        taxAmount,
        total,
        notes,
        terms: ESTIMATE_TERMS,
      });
      await updateProperty(property.id, { status: "estimated", estimateId: id });
      router.push(`/estimates/${id}`);
    } catch (e) {
      setError("見積書の作成に失敗しました。もう一度お試しください。");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  // Property picker (no propertyId given)
  if (!propertyId) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <Link href="/estimates" className="p-2 hover:bg-slate-100 rounded-lg text-slate-500">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h2 className="text-2xl font-bold text-slate-900">新規見積作成</h2>
            <p className="text-sm text-slate-500 mt-0.5">見積を作成する物件を選択してください</p>
          </div>
        </div>
        <div className="space-y-2">
          {allProps.length === 0 ? (
            <div className="text-center py-10 text-slate-400">
              物件がまだ登録されていません。
              <Link href="/properties/new" className="ml-1 text-blue-600 hover:underline">物件を作成する</Link>
            </div>
          ) : (
            allProps.map((p) => (
              <button
                key={p.id}
                onClick={() => setPropertyId(p.id)}
                className="w-full flex items-center justify-between p-4 bg-white rounded-xl border border-slate-100 shadow-sm hover:border-blue-200 hover:shadow-md transition-all text-left group"
              >
                <div>
                  <p className="font-semibold text-slate-900 group-hover:text-blue-600">{p.name}</p>
                  <p className="text-sm text-slate-400">{p.ownerName} 様 · {p.floorPlan}</p>
                </div>
                <ChevronRight size={16} className="text-slate-300 group-hover:text-blue-400" />
              </button>
            ))
          )}
        </div>
      </div>
    );
  }

  if (!property) {
    return <div className="text-center py-16 text-slate-500">物件が見つかりません</div>;
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Link href="/estimates" className="p-2 hover:bg-slate-100 rounded-lg text-slate-500">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h2 className="text-2xl font-bold text-slate-900">見積書作成</h2>
          <p className="text-sm text-slate-500 mt-0.5">{property.name} · {property.ownerName} 様</p>
        </div>
      </div>

      <div className="space-y-5">
        {/* Customer info */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              お客様名 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">工事住所</label>
            <input
              type="text"
              value={customerAddress}
              onChange={(e) => setCustomerAddress(e.target.value)}
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">発行日</label>
            <p className="text-sm text-slate-700 bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-100">
              {today.toLocaleDateString("ja-JP")}
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">有効期限</label>
            <p className="text-sm text-slate-700 bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-100">
              {expiry.toLocaleDateString("ja-JP")}（{ESTIMATE_VALIDITY_DAYS}日間）
            </p>
          </div>
        </div>

        {/* Line items */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">工事明細</h3>
            <span className="text-sm text-slate-400">{lineItems.length} 件</span>
          </div>

          {/* Table header */}
          <div className="hidden md:grid grid-cols-[1fr_80px_90px_90px_90px_36px] gap-3 px-6 py-2.5 bg-slate-50 border-b border-slate-100 text-xs font-medium text-slate-500">
            <span>工事内容</span>
            <span className="text-center">単位</span>
            <span className="text-right">数量</span>
            <span className="text-right">単価</span>
            <span className="text-right">金額</span>
            <span />
          </div>

          <div className="divide-y divide-slate-50">
            {lineItems.map((item) => (
              <div key={item.id} className="grid grid-cols-1 md:grid-cols-[1fr_80px_90px_90px_90px_36px] gap-3 items-center px-6 py-3">
                {/* Description + work type */}
                <div className="flex flex-col gap-1.5">
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) => updateItem(item.id, { description: e.target.value })}
                    placeholder="工事内容を入力"
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <select
                    value={item.workType}
                    onChange={(e) => {
                      const wt = e.target.value as WorkType;
                      const up = DEFAULT_UNIT_PRICES.find((p) => p.workType === wt);
                      updateItem(item.id, {
                        workType: wt,
                        unit: up?.unit ?? item.unit,
                        unitPrice: up?.unitPrice ?? item.unitPrice,
                        amount: item.quantity * (up?.unitPrice ?? item.unitPrice),
                      });
                    }}
                    className="w-full px-2 py-1 border border-slate-200 rounded-lg text-xs text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  >
                    {(Object.keys(WORK_TYPE_LABELS) as WorkType[]).map((wt) => (
                      <option key={wt} value={wt}>{WORK_TYPE_LABELS[wt]}</option>
                    ))}
                  </select>
                </div>

                {/* Unit */}
                <div>
                  <span className="md:hidden text-xs text-slate-400 block mb-1">単位</span>
                  <select
                    value={item.unit}
                    onChange={(e) => updateItem(item.id, { unit: e.target.value })}
                    className="w-full px-2 py-2 border border-slate-200 rounded-lg text-sm text-center focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  >
                    {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>

                {/* Quantity */}
                <div>
                  <span className="md:hidden text-xs text-slate-400 block mb-1">数量</span>
                  <input
                    type="number"
                    min={0}
                    step={0.01}
                    value={item.quantity}
                    onChange={(e) => updateItem(item.id, { quantity: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Unit price */}
                <div>
                  <span className="md:hidden text-xs text-slate-400 block mb-1">単価</span>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={item.unitPrice}
                    onChange={(e) => updateItem(item.id, { unitPrice: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Amount */}
                <div className="text-right">
                  <span className="md:hidden text-xs text-slate-400 block mb-1">金額</span>
                  <span className="text-sm font-medium text-slate-900">{formatCurrency(item.amount)}</span>
                </div>

                {/* Remove */}
                <button
                  onClick={() => removeItem(item.id)}
                  className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors mx-auto"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>

          <div className="px-6 py-3 border-t border-slate-100">
            <button
              onClick={addItem}
              className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800 font-medium transition-colors"
            >
              <Plus size={14} /> 行を追加
            </button>
          </div>
        </div>

        {/* Totals */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <div className="max-w-xs ml-auto space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">小計</span>
              <span className="font-medium text-slate-900">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">消費税（10%）</span>
              <span className="font-medium text-slate-900">{formatCurrency(taxAmount)}</span>
            </div>
            <div className="flex justify-between text-base font-bold border-t border-slate-100 pt-2">
              <span className="text-slate-900">合計（税込）</span>
              <span className="text-blue-600 text-xl">{formatCurrency(total)}</span>
            </div>
          </div>
        </div>

        {/* Notes */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <label className="block text-sm font-medium text-slate-700 mb-2">備考</label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="特記事項があれば記載してください"
            className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 pb-6">
          <Link
            href="/estimates"
            className="flex-1 py-3 text-center border border-slate-200 text-slate-700 rounded-xl text-sm font-medium hover:bg-slate-50 transition-colors"
          >
            キャンセル
          </Link>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl text-sm font-semibold transition-colors"
          >
            {submitting ? "作成中..." : "見積書を作成する →"}
          </button>
        </div>
      </div>
    </div>
  );
}
