import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInAnonymously,
  signOut,
  onAuthStateChanged,
  updateProfile,
  type User as FirebaseUser,
} from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "./config";
import type { User, UserRole } from "@/types";

export async function signIn(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email, password);
}

export async function signUp(
  email: string,
  password: string,
  displayName: string,
  role: UserRole = "staff"
) {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(credential.user, { displayName });
  await setDoc(doc(db, "users", credential.user.uid), {
    uid: credential.user.uid,
    email,
    displayName,
    role,
    createdAt: serverTimestamp(),
  });
  return credential;
}

export async function signInAsGuest() {
  return signInAnonymously(auth);
}

export async function logOut() {
  return signOut(auth);
}

export function onAuthChange(callback: (user: FirebaseUser | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export async function getUserProfile(uid: string): Promise<User | null> {
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) return null;
  const data = snap.data();
  return {
    ...data,
    createdAt: data.createdAt?.toDate() ?? new Date(),
  } as User;
}

// ログイン時にFirestoreプロフィールが存在しない場合は自動作成（失敗時はAuth情報でフォールバック）
export async function ensureUserProfile(fbUser: FirebaseUser): Promise<User> {
  try {
    const existing = await getUserProfile(fbUser.uid);
    if (existing) return existing;

    const profile = {
      uid: fbUser.uid,
      email: fbUser.email ?? "",
      displayName: fbUser.displayName ?? fbUser.email?.split("@")[0] ?? "ユーザー",
      role: "staff" as const,
      createdAt: serverTimestamp(),
    };
    await setDoc(doc(db, "users", fbUser.uid), profile);
    return { ...profile, createdAt: new Date() };
  } catch {
    // Firestoreへのアクセスに失敗した場合はAuth情報のみで返す
    return {
      uid: fbUser.uid,
      email: fbUser.email ?? "",
      displayName: fbUser.displayName ?? fbUser.email?.split("@")[0] ?? "ユーザー",
      role: "staff",
      createdAt: new Date(),
    };
  }
}
