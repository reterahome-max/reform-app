export type UserRole = "admin" | "staff" | "customer";
export interface User { uid: string; email: string; displayName: string; role: UserRole; createdAt: Date; }

export interface Customer { id: string; name: string; email: string; phone: string; address: string; createdAt: Date; updatedAt: Date; }

export type BuildingType = "house" | "apartment" | "store";
export type FloorPlan = "1R"|"1K"|"1DK"|"1LDK"|"2K"|"2DK"|"2LDK"|"3K"|"3DK"|"3LDK"|"4LDK以上";
export type PropertyStatus = "draft"|"surveying"|"estimated"|"contracted"|"cancelled";

export interface Property {
  id: string; name: string; ownerName: string;
  buildingType: BuildingType; floorPlan: FloorPlan;
  address: string; status: PropertyStatus;
  staffId: string; staffName: string;
  surveyId?: string; estimateId?: string;
  createdAt: Date; updatedAt: Date;
}

// ─── Measurement types ─────────────────────────────────────────────────────
export type Direction = "north" | "east" | "south" | "west";
export type DeductionMethod = "individual" | "loss_rate";
export type MeasurementStatus = "not_measured" | "measuring" | "completed";
export type MeasurementRoomCategory =
  | "LDK" | "LD" | "DK" | "K" | "one_room"
  | "bedroom" | "washroom" | "bathroom" | "toilet"
  | "entrance" | "corridor" | "storage" | "other";

export interface Opening {
  id: string;
  type: "door" | "window";
  label: string;
  width: number;
  height: number;
}

export interface WallMeasurement {
  direction: Direction;
  width: number;
  height: number;
  openings: Opening[];
  deductionMethod: DeductionMethod;
  lossRate: number;
  photoUrl: string;
  completed: boolean;
}

export interface MeasurementRoom {
  id: string;
  propertyId: string;
  name: string;
  category: MeasurementRoomCategory;
  order: number;
  status: MeasurementStatus;
  walls: WallMeasurement[];
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Survey / Estimate types ────────────────────────────────────────────────
export type RoomType = "living"|"bedroom"|"kitchen"|"bathroom"|"toilet"|"entrance"|"corridor"|"other";
export type WorkType = "wall_painting"|"floor_replacement"|"ceiling_repair"|"window_replacement"|"door_replacement"|"kitchen_renovation"|"bathroom_renovation"|"toilet_renovation"|"waterproofing"|"insulation"|"electrical"|"plumbing"|"other";
export type ConditionLevel = "good"|"fair"|"poor"|"critical";

export interface SurveyItem {
  id: string; roomType: RoomType; workType: WorkType; condition: ConditionLevel;
  description: string; width?: number; height?: number; length?: number;
  area?: number; quantity?: number; photos: string[]; notes: string;
}
export type SurveyStatus = "draft"|"in_progress"|"completed"|"cancelled";
export interface Survey {
  id: string; propertyId?: string; customerId: string; customerName: string;
  address: string; surveyDate: Date; staffId: string; staffName: string;
  status: SurveyStatus; items: SurveyItem[]; notes: string; createdAt: Date; updatedAt: Date;
}
export interface EstimateLineItem {
  id: string; surveyItemId: string; description: string; workType: WorkType; roomType: RoomType;
  unit: string; quantity: number; unitPrice: number; amount: number; notes: string;
}
export type EstimateStatus = "draft"|"sent"|"approved"|"rejected"|"expired";
export interface Estimate {
  id: string; propertyId?: string; surveyId: string; customerId: string; customerName: string;
  customerAddress: string; staffId: string; staffName: string; estimateNumber: string;
  issueDate: Date; expiryDate: Date; status: EstimateStatus; lineItems: EstimateLineItem[];
  subtotal: number; taxRate: number; taxAmount: number; total: number; notes: string; terms: string;
  createdAt: Date; updatedAt: Date;
}
export interface UnitPriceItem { id: string; workType: WorkType; name: string; unit: string; unitPrice: number; description: string; }

// ─── Master / Settings / Photos ───────────────────────────────────────────────
export type MasterCategory = "interior" | "equipment" | "exterior" | "electrical" | "other";

export interface MasterPriceItem {
  id: string;
  name: string;
  category: MasterCategory;
  workType: WorkType;
  unit: string;
  unitPrice: number;
  lossRate: number;
  isDefault?: boolean;
}

export interface CompanySettings {
  name: string;
  address: string;
  phone: string;
  email: string;
  logoUrl: string;
  estimateTemplate: 1 | 2 | 3 | 4 | 5;
  validityDays: number;
  paymentTerms: string;
  defaultNotes: string;
  customerPin: string;
}

export interface PropertyPhoto {
  id: string;
  propertyId: string;
  type: "before" | "after";
  url: string;
  caption: string;
  roomName: string;
  createdAt: Date;
}
