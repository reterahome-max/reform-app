import {
  collection, doc, addDoc, updateDoc, deleteDoc, setDoc,
  getDocs, query, orderBy, serverTimestamp,
} from "firebase/firestore";
import { db, auth } from "./config";
import { DEFAULT_UNIT_PRICES, WORK_TYPE_CATEGORY } from "@/constants";
import type { MasterPriceItem } from "@/types";

function masterRef() {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Not authenticated");
  return collection(db, "users", uid, "masterPrices");
}

export async function getMasterPrices(): Promise<MasterPriceItem[]> {
  const defaults: MasterPriceItem[] = DEFAULT_UNIT_PRICES.map((p) => ({
    id: `default-${p.id}`,
    name: p.name,
    category: WORK_TYPE_CATEGORY[p.workType] ?? "other",
    workType: p.workType,
    unit: p.unit,
    unitPrice: p.unitPrice,
    lossRate: 10,
    isDefault: true,
  }));

  try {
    const snap = await getDocs(query(masterRef(), orderBy("createdAt", "desc")));

    // Build a map of Firestore docs — includes overrides for default-* items
    const firestoreMap = new Map<string, Record<string, unknown>>();
    snap.docs.forEach((d) => firestoreMap.set(d.id, d.data() as Record<string, unknown>));

    // Merge defaults with any Firestore overrides
    const mergedDefaults: MasterPriceItem[] = [];
    for (const def of defaults) {
      const override = firestoreMap.get(def.id);
      if (override) {
        if (override.deleted) continue; // user deleted this default
        mergedDefaults.push({ ...def, ...override, id: def.id, isDefault: true });
      } else {
        mergedDefaults.push(def);
      }
    }

    // Custom items only (skip default-* docs, already handled above)
    const custom: MasterPriceItem[] = snap.docs
      .filter((d) => !d.id.startsWith("default-"))
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<MasterPriceItem, "id">),
        isDefault: false,
      }));

    return [...mergedDefaults, ...custom];
  } catch {
    return defaults;
  }
}

export async function createMasterPrice(
  data: Omit<MasterPriceItem, "id" | "isDefault">
): Promise<string> {
  const ref = await addDoc(masterRef(), {
    ...data,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateMasterPrice(
  id: string,
  data: Partial<Omit<MasterPriceItem, "id" | "isDefault">>
): Promise<void> {
  // setDoc with merge works for both new docs (default-*) and existing custom docs
  await setDoc(doc(masterRef(), id), { ...data, updatedAt: serverTimestamp() }, { merge: true });
}

export async function deleteMasterPrice(id: string): Promise<void> {
  if (id.startsWith("default-")) {
    // Hardcoded defaults can't be truly deleted — store a tombstone to hide them
    await setDoc(doc(masterRef(), id), { deleted: true }, { merge: true });
  } else {
    await deleteDoc(doc(masterRef(), id));
  }
}
