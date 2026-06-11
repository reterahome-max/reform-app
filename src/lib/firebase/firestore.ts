import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "./config";
import type { Customer, Survey, Estimate, Property } from "@/types";

// ─── Properties ───────────────────────────────────────────────────────────────

export async function createProperty(data: Omit<Property, "id" | "createdAt" | "updatedAt">) {
  const ref = await addDoc(collection(db, "properties"), {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getProperties(filters?: {
  buildingType?: string;
  status?: string;
  staffId?: string;
}): Promise<Property[]> {
  const constraints: Parameters<typeof query>[1][] = [orderBy("createdAt", "desc")];
  if (filters?.buildingType) constraints.push(where("buildingType", "==", filters.buildingType));
  if (filters?.status) constraints.push(where("status", "==", filters.status));
  if (filters?.staffId) constraints.push(where("staffId", "==", filters.staffId));
  const snap = await getDocs(query(collection(db, "properties"), ...constraints));
  return snap.docs.map((d) => firestoreToProperty(d.id, d.data()));
}

export async function getProperty(id: string): Promise<Property | null> {
  const snap = await getDoc(doc(db, "properties", id));
  if (!snap.exists()) return null;
  return firestoreToProperty(snap.id, snap.data());
}

export async function updateProperty(id: string, data: Partial<Property>) {
  await updateDoc(doc(db, "properties", id), { ...data, updatedAt: serverTimestamp() });
}

export async function deleteProperty(id: string) {
  await deleteDoc(doc(db, "properties", id));
}

function firestoreToProperty(id: string, data: Record<string, unknown>): Property {
  return {
    ...(data as Omit<Property, "id" | "createdAt" | "updatedAt">),
    id,
    createdAt: (data.createdAt as Timestamp)?.toDate() ?? new Date(),
    updatedAt: (data.updatedAt as Timestamp)?.toDate() ?? new Date(),
  };
}

// ─── Customers ────────────────────────────────────────────────────────────────

export async function createCustomer(data: Omit<Customer, "id" | "createdAt" | "updatedAt">) {
  const ref = await addDoc(collection(db, "customers"), {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getCustomers(): Promise<Customer[]> {
  const snap = await getDocs(query(collection(db, "customers"), orderBy("createdAt", "desc")));
  return snap.docs.map((d) => firestoreToCustomer(d.id, d.data()));
}

export async function getCustomer(id: string): Promise<Customer | null> {
  const snap = await getDoc(doc(db, "customers", id));
  if (!snap.exists()) return null;
  return firestoreToCustomer(snap.id, snap.data());
}

export async function updateCustomer(id: string, data: Partial<Customer>) {
  await updateDoc(doc(db, "customers", id), { ...data, updatedAt: serverTimestamp() });
}

export async function deleteCustomer(id: string) {
  await deleteDoc(doc(db, "customers", id));
}

function firestoreToCustomer(id: string, data: Record<string, unknown>): Customer {
  return {
    id,
    name: data.name as string,
    email: data.email as string,
    phone: data.phone as string,
    address: data.address as string,
    createdAt: (data.createdAt as Timestamp)?.toDate() ?? new Date(),
    updatedAt: (data.updatedAt as Timestamp)?.toDate() ?? new Date(),
  };
}

// ─── Surveys ──────────────────────────────────────────────────────────────────

export async function createSurvey(data: Omit<Survey, "id" | "createdAt" | "updatedAt">) {
  const ref = await addDoc(collection(db, "surveys"), {
    ...data,
    surveyDate: Timestamp.fromDate(data.surveyDate),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getSurveys(customerId?: string): Promise<Survey[]> {
  const constraints = customerId
    ? [where("customerId", "==", customerId), orderBy("createdAt", "desc")]
    : [orderBy("createdAt", "desc")];
  const snap = await getDocs(query(collection(db, "surveys"), ...constraints));
  return snap.docs.map((d) => firestoreToSurvey(d.id, d.data()));
}

export async function getSurvey(id: string): Promise<Survey | null> {
  const snap = await getDoc(doc(db, "surveys", id));
  if (!snap.exists()) return null;
  return firestoreToSurvey(snap.id, snap.data());
}

export async function updateSurvey(id: string, data: Partial<Survey>) {
  const payload: Record<string, unknown> = { ...data, updatedAt: serverTimestamp() };
  if (data.surveyDate) payload.surveyDate = Timestamp.fromDate(data.surveyDate);
  await updateDoc(doc(db, "surveys", id), payload);
}

function firestoreToSurvey(id: string, data: Record<string, unknown>): Survey {
  return {
    ...(data as Omit<Survey, "id" | "surveyDate" | "createdAt" | "updatedAt">),
    id,
    surveyDate: (data.surveyDate as Timestamp)?.toDate() ?? new Date(),
    createdAt: (data.createdAt as Timestamp)?.toDate() ?? new Date(),
    updatedAt: (data.updatedAt as Timestamp)?.toDate() ?? new Date(),
  };
}

// ─── Estimates ────────────────────────────────────────────────────────────────

export async function createEstimate(data: Omit<Estimate, "id" | "createdAt" | "updatedAt">) {
  const ref = await addDoc(collection(db, "estimates"), {
    ...data,
    issueDate: Timestamp.fromDate(data.issueDate),
    expiryDate: Timestamp.fromDate(data.expiryDate),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getEstimates(surveyId?: string): Promise<Estimate[]> {
  const constraints = surveyId
    ? [where("surveyId", "==", surveyId), orderBy("createdAt", "desc")]
    : [orderBy("createdAt", "desc")];
  const snap = await getDocs(query(collection(db, "estimates"), ...constraints));
  return snap.docs.map((d) => firestoreToEstimate(d.id, d.data()));
}

export async function getEstimate(id: string): Promise<Estimate | null> {
  const snap = await getDoc(doc(db, "estimates", id));
  if (!snap.exists()) return null;
  return firestoreToEstimate(snap.id, snap.data());
}

export async function updateEstimate(id: string, data: Partial<Estimate>) {
  const payload: Record<string, unknown> = { ...data, updatedAt: serverTimestamp() };
  if (data.issueDate) payload.issueDate = Timestamp.fromDate(data.issueDate);
  if (data.expiryDate) payload.expiryDate = Timestamp.fromDate(data.expiryDate);
  await updateDoc(doc(db, "estimates", id), payload);
}

function firestoreToEstimate(id: string, data: Record<string, unknown>): Estimate {
  return {
    ...(data as Omit<Estimate, "id" | "issueDate" | "expiryDate" | "createdAt" | "updatedAt">),
    id,
    issueDate: (data.issueDate as Timestamp)?.toDate() ?? new Date(),
    expiryDate: (data.expiryDate as Timestamp)?.toDate() ?? new Date(),
    createdAt: (data.createdAt as Timestamp)?.toDate() ?? new Date(),
    updatedAt: (data.updatedAt as Timestamp)?.toDate() ?? new Date(),
  };
}

export async function generateEstimateNumber(): Promise<string> {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const snap = await getDocs(
    query(collection(db, "estimates"), where("estimateNumber", ">=", `EST-${year}${month}`))
  );
  const seq = String(snap.size + 1).padStart(4, "0");
  return `EST-${year}${month}-${seq}`;
}
