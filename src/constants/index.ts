import type {
  RoomType, WorkType, ConditionLevel, UnitPriceItem,
  BuildingType, FloorPlan, PropertyStatus,
} from "@/types";

export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  living: "リビング",
  bedroom: "寝室",
  kitchen: "キッチン",
  bathroom: "浴室",
  toilet: "トイレ",
  entrance: "玄関",
  corridor: "廊下",
  other: "その他",
};

export const WORK_TYPE_LABELS: Record<WorkType, string> = {
  wall_painting: "壁塗装",
  floor_replacement: "床材交換",
  ceiling_repair: "天井修繕",
  window_replacement: "窓交換",
  door_replacement: "ドア交換",
  kitchen_renovation: "キッチンリフォーム",
  bathroom_renovation: "浴室リフォーム",
  toilet_renovation: "トイレリフォーム",
  waterproofing: "防水工事",
  insulation: "断熱工事",
  electrical: "電気工事",
  plumbing: "給排水工事",
  other: "その他",
};

export const CONDITION_LABELS: Record<ConditionLevel, string> = {
  good: "良好",
  fair: "普通",
  poor: "要補修",
  critical: "緊急対応必要",
};

export const CONDITION_COLORS: Record<ConditionLevel, string> = {
  good: "text-green-600 bg-green-50",
  fair: "text-yellow-600 bg-yellow-50",
  poor: "text-orange-600 bg-orange-50",
  critical: "text-red-600 bg-red-50",
};

export const BUILDING_TYPE_LABELS: Record<BuildingType, string> = {
  house: "戸建て",
  apartment: "集合住宅",
  store: "店舗・事務所",
};

export const FLOOR_PLANS: FloorPlan[] = [
  "1R", "1K", "1DK", "1LDK",
  "2K", "2DK", "2LDK",
  "3K", "3DK", "3LDK",
  "4LDK以上",
];

export const PROPERTY_STATUS_LABELS: Record<PropertyStatus, string> = {
  draft: "下書き",
  surveying: "調査中",
  estimated: "見積済み",
  contracted: "受注済み",
  cancelled: "キャンセル",
};

export const PROPERTY_STATUS_COLORS: Record<PropertyStatus, string> = {
  draft: "text-slate-600 bg-slate-100",
  surveying: "text-blue-600 bg-blue-100",
  estimated: "text-yellow-700 bg-yellow-100",
  contracted: "text-green-700 bg-green-100",
  cancelled: "text-red-600 bg-red-100",
};

export const CUSTOMER_MODE_PIN = "1234";

export const TAX_RATE = 0.1;

export const DEFAULT_UNIT_PRICES: UnitPriceItem[] = [
  { id: "1", workType: "wall_painting", name: "壁塗装（一般）", unit: "㎡", unitPrice: 2500, description: "" },
  { id: "2", workType: "wall_painting", name: "壁塗装（プレミアム）", unit: "㎡", unitPrice: 4500, description: "" },
  { id: "3", workType: "floor_replacement", name: "フローリング張り替え", unit: "㎡", unitPrice: 8000, description: "" },
  { id: "4", workType: "floor_replacement", name: "クッションフロア", unit: "㎡", unitPrice: 3500, description: "" },
  { id: "5", workType: "ceiling_repair", name: "天井クロス張り替え", unit: "㎡", unitPrice: 2000, description: "" },
  { id: "6", workType: "window_replacement", name: "窓交換（引き違い窓）", unit: "箇所", unitPrice: 150000, description: "" },
  { id: "7", workType: "door_replacement", name: "室内ドア交換", unit: "枚", unitPrice: 80000, description: "" },
  { id: "8", workType: "kitchen_renovation", name: "システムキッチン交換", unit: "式", unitPrice: 500000, description: "" },
  { id: "9", workType: "bathroom_renovation", name: "ユニットバス交換", unit: "式", unitPrice: 700000, description: "" },
  { id: "10", workType: "toilet_renovation", name: "トイレ交換（標準）", unit: "式", unitPrice: 200000, description: "" },
  { id: "11", workType: "waterproofing", name: "防水工事（ウレタン）", unit: "㎡", unitPrice: 5000, description: "" },
  { id: "12", workType: "insulation", name: "断熱材施工", unit: "㎡", unitPrice: 4000, description: "" },
  { id: "13", workType: "electrical", name: "コンセント増設", unit: "箇所", unitPrice: 15000, description: "" },
  { id: "14", workType: "plumbing", name: "給水管交換", unit: "m", unitPrice: 12000, description: "" },
];

export const ESTIMATE_VALIDITY_DAYS = 30;

export const WORK_TYPE_CATEGORY: Record<WorkType, import("@/types").MasterCategory> = {
  wall_painting:      "interior",
  floor_replacement:  "interior",
  ceiling_repair:     "interior",
  door_replacement:   "interior",
  window_replacement: "exterior",
  waterproofing:      "exterior",
  insulation:         "exterior",
  kitchen_renovation: "equipment",
  bathroom_renovation:"equipment",
  toilet_renovation:  "equipment",
  plumbing:           "equipment",
  electrical:         "electrical",
  other:              "other",
};

export const MASTER_CATEGORY_LABELS: Record<import("@/types").MasterCategory, string> = {
  interior:   "内装",
  equipment:  "設備",
  exterior:   "外装",
  electrical: "電気",
  other:      "その他",
};

export const ESTIMATE_TERMS = `1. 本見積書の有効期限は発行日から${ESTIMATE_VALIDITY_DAYS}日間です。
2. 工事開始前にご契約書を締結いたします。
3. 工事代金のお支払いは工事完了後1ヶ月以内にお願いします。
4. 材料費の価格変動により、見積金額が変更となる場合がございます。
5. 追加工事が発生した場合は、別途ご相談いたします。`;
