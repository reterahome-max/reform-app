"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Home, Building2, Store, Check } from "lucide-react";
import { createProperty } from "@/lib/firebase/firestore";
import { useAuth } from "@/hooks/useAuth";
import { FLOOR_PLANS } from "@/constants";
import type { BuildingType, FloorPlan } from "@/types";

const schema = z.object({
  name: z.string().min(1, "物件名を入力してください"),
  ownerName: z.string().min(1, "施主名を入力してください"),
  buildingType: z.enum(["house", "apartment", "store"] as const),
  floorPlan: z.enum(FLOOR_PLANS as [FloorPlan, ...FloorPlan[]]),
  address: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const BUILDING_TYPES: { type: BuildingType; label: string; sub: string; Icon: React.ElementType; selected: string; icon: string }[] = [
  {
    type: "house",
    label: "戸建て",
    sub: "一軒家・木造・RC",
    Icon: Home,
    selected: "border-blue-500 bg-blue-50 ring-2 ring-blue-200",
    icon: "text-blue-500",
  },
  {
    type: "apartment",
    label: "集合住宅",
    sub: "マンション・アパート",
    Icon: Building2,
    selected: "border-purple-500 bg-purple-50 ring-2 ring-purple-200",
    icon: "text-purple-500",
  },
  {
    type: "store",
    label: "店舗・事務所",
    sub: "テナント・オフィス",
    Icon: Store,
    selected: "border-orange-500 bg-orange-50 ring-2 ring-orange-200",
    icon: "text-orange-500",
  },
];

export default function NewPropertyPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { buildingType: "house", floorPlan: "3LDK" },
  });

  const buildingType = watch("buildingType");
  const floorPlan = watch("floorPlan");

  const onSubmit = async (data: FormData) => {
    setSubmitting(true);
    setError("");
    try {
      const id = await createProperty({
        ...data,
        address: data.address ?? "",
        status: "draft",
        staffId: user?.uid ?? "",
        staffName: user?.displayName ?? "",
      });
      router.push(`/properties/${id}`);
    } catch {
      setError("物件の作成に失敗しました。もう一度お試しください。");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      {/* ヘッダー */}
      <div className="flex items-center gap-3 mb-8">
        <Link
          href="/properties"
          className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-500"
        >
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h2 className="text-2xl font-bold text-slate-900">新規物件作成</h2>
          <p className="text-sm text-slate-500 mt-0.5">基本情報を入力してください</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">

        {/* 建物種別 */}
        <section data-tour="building-type-section" className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h3 className="font-semibold text-slate-900 mb-4">
            建物種別 <span className="text-red-500">*</span>
          </h3>
          <div className="grid grid-cols-3 gap-3">
            {BUILDING_TYPES.map(({ type, label, sub, Icon, selected, icon }) => (
              <button
                key={type}
                type="button"
                onClick={() => setValue("buildingType", type, { shouldValidate: true })}
                className={`relative p-5 rounded-xl border-2 transition-all duration-150 text-left ${
                  buildingType === type
                    ? selected
                    : "border-slate-200 hover:border-slate-300 bg-white"
                }`}
              >
                {buildingType === type && (
                  <div className="absolute top-2.5 right-2.5 w-5 h-5 bg-current rounded-full flex items-center justify-center">
                    <Check size={11} className="text-white" strokeWidth={3} />
                  </div>
                )}
                <Icon
                  size={28}
                  className={buildingType === type ? icon : "text-slate-400"}
                />
                <p className={`mt-2.5 font-semibold text-sm ${buildingType === type ? "text-slate-900" : "text-slate-600"}`}>
                  {label}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">{sub}</p>
              </button>
            ))}
          </div>
        </section>

        {/* 間取り */}
        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h3 className="font-semibold text-slate-900 mb-4">
            間取り <span className="text-red-500">*</span>
          </h3>
          <div className="grid grid-cols-4 gap-2">
            {FLOOR_PLANS.map((plan) => (
              <button
                key={plan}
                type="button"
                onClick={() => setValue("floorPlan", plan, { shouldValidate: true })}
                className={`py-3 rounded-xl text-sm font-semibold border-2 transition-all duration-150 ${
                  floorPlan === plan
                    ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                    : "border-slate-200 text-slate-700 hover:border-blue-300 hover:text-blue-600 bg-white"
                }`}
              >
                {plan}
              </button>
            ))}
          </div>
          {errors.floorPlan && (
            <p className="text-red-500 text-xs mt-2">{errors.floorPlan.message}</p>
          )}
        </section>

        {/* 基本情報 */}
        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-5">
          <h3 className="font-semibold text-slate-900">基本情報</h3>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              物件名 <span className="text-red-500">*</span>
            </label>
            <input
              {...register("name")}
              type="text"
              placeholder="例: 田中様邸リフォーム"
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
            {errors.name && (
              <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              施主名 <span className="text-red-500">*</span>
            </label>
            <input
              {...register("ownerName")}
              type="text"
              placeholder="例: 田中 太郎"
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
            {errors.ownerName && (
              <p className="text-red-500 text-xs mt-1">{errors.ownerName.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              物件住所
              <span className="text-slate-400 text-xs font-normal ml-2">（任意）</span>
            </label>
            <input
              {...register("address")}
              type="text"
              placeholder="例: 東京都渋谷区○○ 1-2-3"
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
        </section>

        {/* エラー */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        {/* 送信ボタン */}
        <div className="flex gap-3 pb-4">
          <Link
            href="/properties"
            className="flex-1 py-3 text-center border border-slate-200 text-slate-700 rounded-xl text-sm font-medium hover:bg-slate-50 transition-colors"
          >
            キャンセル
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl text-sm font-semibold transition-colors"
          >
            {submitting ? "作成中..." : "物件を作成する →"}
          </button>
        </div>
      </form>
    </div>
  );
}
