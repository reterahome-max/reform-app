import {
  collection, doc, addDoc, updateDoc, getDocs,
  getDoc, writeBatch, serverTimestamp, Timestamp, orderBy, query,
} from "firebase/firestore";
import { db } from "./config";
import type { MeasurementRoom } from "@/types";

const roomsRef = (propertyId: string) =>
  collection(db, "properties", propertyId, "rooms");

const roomRef = (propertyId: string, roomId: string) =>
  doc(db, "properties", propertyId, "rooms", roomId);

export async function getRooms(propertyId: string): Promise<MeasurementRoom[]> {
  const snap = await getDocs(query(roomsRef(propertyId), orderBy("order", "asc")));
  return snap.docs.map((d) => firestoreToRoom(d.id, propertyId, d.data()));
}

export async function getRoom(propertyId: string, roomId: string): Promise<MeasurementRoom | null> {
  const snap = await getDoc(roomRef(propertyId, roomId));
  if (!snap.exists()) return null;
  return firestoreToRoom(snap.id, propertyId, snap.data());
}

export async function createRooms(
  propertyId: string,
  rooms: Omit<MeasurementRoom, "id" | "createdAt" | "updatedAt">[]
): Promise<void> {
  const batch = writeBatch(db);
  rooms.forEach((room) => {
    const ref = doc(roomsRef(propertyId));
    batch.set(ref, {
      ...room,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
  await batch.commit();
}

export async function updateRoom(
  propertyId: string,
  roomId: string,
  data: Partial<MeasurementRoom>
): Promise<void> {
  await updateDoc(roomRef(propertyId, roomId), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

function firestoreToRoom(
  id: string,
  propertyId: string,
  data: Record<string, unknown>
): MeasurementRoom {
  return {
    ...(data as Omit<MeasurementRoom, "id" | "createdAt" | "updatedAt">),
    id,
    propertyId,
    createdAt: (data.createdAt as Timestamp)?.toDate() ?? new Date(),
    updatedAt: (data.updatedAt as Timestamp)?.toDate() ?? new Date(),
  };
}
