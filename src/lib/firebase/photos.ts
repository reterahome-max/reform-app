import {
  collection, doc, addDoc, updateDoc, deleteDoc,
  getDocs, query, orderBy, serverTimestamp, Timestamp,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { db, storage } from "./config";
import type { PropertyPhoto } from "@/types";

function photosRef(propertyId: string) {
  return collection(db, "properties", propertyId, "photos");
}

export async function getPhotos(propertyId: string): Promise<PropertyPhoto[]> {
  const snap = await getDocs(query(photosRef(propertyId), orderBy("createdAt", "asc")));
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<PropertyPhoto, "id" | "createdAt">),
    createdAt: (d.data().createdAt as Timestamp)?.toDate() ?? new Date(),
  }));
}

export async function uploadPhoto(
  propertyId: string,
  file: File,
  type: "before" | "after",
  caption = "",
  roomName = ""
): Promise<PropertyPhoto> {
  const filename = `${Date.now()}_${file.name}`;
  const storageRef = ref(storage, `properties/${propertyId}/photos/${filename}`);
  const snapshot = await uploadBytes(storageRef, file);
  const url = await getDownloadURL(snapshot.ref);

  const docRef = await addDoc(photosRef(propertyId), {
    propertyId, type, url, caption, roomName,
    storagePath: snapshot.ref.fullPath,
    createdAt: serverTimestamp(),
  });

  return { id: docRef.id, propertyId, type, url, caption, roomName, createdAt: new Date() };
}

export async function updatePhoto(
  propertyId: string,
  photoId: string,
  data: Partial<Pick<PropertyPhoto, "caption" | "roomName">>
): Promise<void> {
  await updateDoc(doc(photosRef(propertyId), photoId), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

export async function deletePhoto(
  propertyId: string,
  photoId: string,
  storagePath?: string
): Promise<void> {
  await deleteDoc(doc(photosRef(propertyId), photoId));
  if (storagePath) {
    try {
      await deleteObject(ref(storage, storagePath));
    } catch {
      // Storage object may not exist, ignore
    }
  }
}
