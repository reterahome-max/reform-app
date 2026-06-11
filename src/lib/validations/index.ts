import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("有効なメールアドレスを入力してください"),
  password: z.string().min(6, "パスワードは6文字以上で入力してください"),
});

export const registerSchema = z.object({
  displayName: z.string().min(2, "名前は2文字以上で入力してください"),
  email: z.string().email("有効なメールアドレスを入力してください"),
  password: z.string().min(6, "パスワードは6文字以上で入力してください"),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: "パスワードが一致しません",
  path: ["confirmPassword"],
});

export const customerSchema = z.object({
  name: z.string().min(1, "お客様名を入力してください"),
  email: z.string().email("有効なメールアドレスを入力してください").or(z.literal("")),
  phone: z.string().min(10, "有効な電話番号を入力してください"),
  address: z.string().min(1, "住所を入力してください"),
});

export const surveyItemSchema = z.object({
  roomType: z.enum(["living", "bedroom", "kitchen", "bathroom", "toilet", "entrance", "corridor", "other"]),
  workType: z.enum([
    "wall_painting", "floor_replacement", "ceiling_repair", "window_replacement",
    "door_replacement", "kitchen_renovation", "bathroom_renovation", "toilet_renovation",
    "waterproofing", "insulation", "electrical", "plumbing", "other",
  ]),
  condition: z.enum(["good", "fair", "poor", "critical"]),
  description: z.string().min(1, "説明を入力してください"),
  width: z.number().positive().optional(),
  height: z.number().positive().optional(),
  length: z.number().positive().optional(),
  area: z.number().positive().optional(),
  quantity: z.number().positive().optional(),
  notes: z.string().optional(),
});

export const surveySchema = z.object({
  customerId: z.string().min(1, "お客様を選択してください"),
  address: z.string().min(1, "住所を入力してください"),
  surveyDate: z.string().min(1, "調査日を入力してください"),
  notes: z.string().optional(),
});

export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;
export type CustomerFormData = z.infer<typeof customerSchema>;
export type SurveyItemFormData = z.infer<typeof surveyItemSchema>;
export type SurveyFormData = z.infer<typeof surveySchema>;
