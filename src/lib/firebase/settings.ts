import { doc, getDoc, setDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "./config";
import { auth } from "./config";
import type { CompanySettings } from "@/types";

export const DEFAULT_SETTINGS: CompanySettings = {
  name: "",
  address: "",
  phone: "",
  email: "",
  logoUrl: "",
  estimateTemplate: 1,
  validityDays: 30,
  paymentTerms: "工事完了後30日以内",
  defaultNotes: "",
  customerPin: "1234",
};

function settingsRef() {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Not authenticated");
  return doc(db, "users", uid, "settings", "company");
}

export async function getSettings(): Promise<CompanySettings> {
  try {
    const snap = await getDoc(settingsRef());
    if (!snap.exists()) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(snap.data() as Partial<CompanySettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(data: Partial<CompanySettings>): Promise<void> {
  await setDoc(settingsRef(), data, { merge: true });
  // Cache PIN in localStorage for fast access
  if (data.customerPin) {
    localStorage.setItem("reform_customer_pin", data.customerPin);
  }
}

export async function uploadLogo(file: File): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Not authenticated");
  const storageRef = ref(storage, `users/${uid}/logo/${file.name}`);
  const snapshot = await uploadBytes(storageRef, file);
  return getDownloadURL(snapshot.ref);
}

export function getCachedPin(): string {
  if (typeof window === "undefined") return "1234";
  return localStorage.getItem("reform_customer_pin") ?? "1234";
}
