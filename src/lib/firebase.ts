import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  addDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

export function formatAuthError(error: unknown): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";
  const host = typeof window !== "undefined" ? window.location.hostname : "this domain";

  if (code === "auth/unauthorized-domain") {
    return `Domain "${host}" is not authorized in Firebase Auth yet. Add "${host}" in Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code === "auth/popup-blocked") {
    return "Your browser blocked the Google Sign-In popup. Allow popups for this site and click Sign In again.";
  }
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
    return "Google Sign-In popup was closed before finishing. Try again.";
  }
  if (code === "auth/operation-not-allowed") {
    return "Google Sign-In provider is disabled in Firebase Console → Authentication → Sign-in method.";
  }
  if (code === "auth/network-request-failed") {
    return "Network error during Google Sign-In. Check your connection and try again.";
  }
  return error instanceof Error ? error.message : "Could not complete Google Sign-In.";
}

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error:", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Please check your Firebase configuration.");
    }
    return false;
  }
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function ensureUserProfile(user: User) {
  const profilePath = `users/${user.uid}`;
  const profileRef = doc(db, "users", user.uid);
  try {
    const snap = await getDoc(profileRef);
    if (!snap.exists()) {
      await setDoc(profileRef, {
        uid: user.uid,
        displayName: (user.displayName || "UCAT Candidate").slice(0, 120),
        photoURL: (user.photoURL || "").slice(0, 512),
        bestVR: 0,
        bestDM: 0,
        bestQR: 0,
        bestSJTBand: 4,
        totalDrills: 0,
        gymHighScore: 0,
        carHighScore: 0,
        reelSolved: 0,
        streakDays: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, profilePath);
  }
}

export async function loadUserProfile(uid: string) {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, "users", uid));
    return snap.exists() ? snap.data() : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function updateUserStats(
  uid: string,
  updates: Partial<{
    bestVR: number;
    bestDM: number;
    bestQR: number;
    bestSJTBand: number;
    totalDrills: number;
    gymHighScore: number;
    carHighScore: number;
    reelSolved: number;
    streakDays: number;
  }>
) {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, "users", uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function savePrivateSettings(
  uid: string,
  email: string,
  settings: {
    theme: "light" | "dark";
    muslimModeEnabled: boolean;
    prayerAlertsEnabled: boolean;
    fajr: string;
    zuhr: string;
    asr: string;
    maghrib: string;
    isha: string;
  }
) {
  const path = `users/${uid}/private/settings`;
  try {
    await setDoc(doc(db, "users", uid, "private", "settings"), {
      uid,
      email: email.slice(0, 200),
      ...settings,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadPrivateSettings(uid: string) {
  const path = `users/${uid}/private/settings`;
  try {
    const snap = await getDoc(doc(db, "users", uid, "private", "settings"));
    return snap.exists() ? snap.data() : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveDrillSession(
  uid: string,
  payload: {
    mode: "exam" | "drill" | "live" | "car" | "reel" | "gym";
    subtest: "VR" | "DM" | "QR" | "SJT" | "MIXED" | "FULL";
    correctCount: number;
    totalQuestions: number;
    scaledScore?: number;
    band?: number;
    avgTimeSec?: number;
    summary?: string;
  }
) {
  const path = `users/${uid}/drillSessions`;
  try {
    await addDoc(collection(db, "users", uid, "drillSessions"), {
      userId: uid,
      ...payload,
      summary: (payload.summary || "").slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchDrillSessions(uid: string) {
  const path = `users/${uid}/drillSessions`;
  try {
    const q = query(
      collection(db, "users", uid, "drillSessions"),
      where("userId", "==", uid),
      orderBy("createdAt", "desc"),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createFirestoreChatThread(
  uid: string,
  title: string,
  topic: "VR" | "DM" | "QR" | "SJT" | "STRATEGY" | "GENERAL",
  questionRef = ""
) {
  const path = `users/${uid}/chatThreads`;
  try {
    const ref = await addDoc(collection(db, "users", uid, "chatThreads"), {
      userId: uid,
      title: title.slice(0, 160),
      topic,
      questionRef: questionRef.slice(0, 200),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchFirestoreChatThreads(uid: string) {
  const path = `users/${uid}/chatThreads`;
  try {
    const q = query(
      collection(db, "users", uid, "chatThreads"),
      where("userId", "==", uid),
      orderBy("updatedAt", "desc"),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function addFirestoreChatMessage(
  uid: string,
  threadId: string,
  role: "user" | "model",
  text: string,
  svgDiagram?: string
) {
  const path = `users/${uid}/chatThreads/${threadId}/messages`;
  try {
    await addDoc(collection(db, "users", uid, "chatThreads", threadId, "messages"), {
      userId: uid,
      role,
      text: text.slice(0, 20000),
      ...(svgDiagram ? { svgDiagram: svgDiagram.slice(0, 30000) } : {}),
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, "users", uid, "chatThreads", threadId), {
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchFirestoreChatMessages(uid: string, threadId: string) {
  const path = `users/${uid}/chatThreads/${threadId}/messages`;
  try {
    const q = query(
      collection(db, "users", uid, "chatThreads", threadId, "messages"),
      where("userId", "==", uid),
      orderBy("createdAt", "asc"),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}
