// Quiz Store Module
// Centralized data access layer for rounds, questions, results, and image uploads.
// Questions are stored and fetched directly from Firebase Firestore Database.

import { quizConfig } from "@/config/quiz-config";
import {
  QuizRound,
  QuizQuestion,
  QuizResult,
  QuizStoreData,
} from "./quiz-types";
import { db } from "./firebase";
import {
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  collection,
  getDocs,
  query,
  where,
  onSnapshot,
} from "firebase/firestore";

export const DEFAULT_ROUNDS: QuizRound[] = [
  {
    id: "round-1",
    roundNumber: 1,
    type: "mcq",
    title: "Round 1: Classic MCQ",
    enabled: true,
    secondsPerQuestion: 60,
    marksPerQuestion: 2,
  },
  {
    id: "round-2",
    roundNumber: 2,
    type: "letter-hunt",
    title: "Round 2: Letter Hunt",
    enabled: true,
    secondsPerQuestion: 60,
    marksPerQuestion: 3,
  },
  {
    id: "round-3",
    roundNumber: 3,
    type: "picture-link",
    title: "Round 3: Picture Link",
    enabled: true,
    secondsPerQuestion: 90,
    marksPerQuestion: 4,
  },
  {
    id: "round-4",
    roundNumber: 4,
    type: "match-order",
    title: "Round 4: Match the Order",
    enabled: true,
    secondsPerQuestion: 90,
    marksPerQuestion: 4,
  },
];

// In-memory runtime store (no localStorage persistence to prevent corruption or tampering)
let memoryStore: QuizStoreData = {
  rounds: DEFAULT_ROUNDS,
  questions: [],
  results: [],
  lastUpdated: new Date().toISOString(),
};

function getLocalStore(): QuizStoreData {
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(quizConfig.storageKey);
    } catch (_) {}
  }
  return memoryStore;
}

// Fetch questions and rounds directly from Firebase Database via API
export async function fetchQuizDataFromDB(): Promise<QuizStoreData> {
  try {
    const res = await fetch("/api/quiz/questions", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      if (data.success && data.questions) {
        const local = getLocalStore();
        const updated: QuizStoreData = {
          ...local,
          rounds: data.rounds && data.rounds.length > 0 ? data.rounds : local.rounds,
          questions: data.questions || [],
          lastUpdated: new Date().toISOString(),
        };
        memoryStore = updated;
        return updated;
      }
    }
  } catch (err) {
    console.warn("Failed to fetch from DB API, using local cache:", err);
  }

  // Fallback to direct Firestore read if available
  if (typeof window !== "undefined" && db) {
    try {
      const snap = await getDoc(doc(db, "quiz_data", "main"));
      if (snap.exists()) {
        const remote = snap.data();
        const local = getLocalStore();
        const updated: QuizStoreData = {
          ...local,
          rounds: remote.rounds || local.rounds,
          questions: remote.questions || [],
          lastUpdated: new Date().toISOString(),
        };
        memoryStore = updated;
        return updated;
      }
    } catch (_) {}
  }

  return getLocalStore();
}

// Synchronous load with automated background database sync
export function loadQuizData(): QuizStoreData {
  const local = getLocalStore();

  // Async background sync with Database
  if (typeof window !== "undefined") {
    fetchQuizDataFromDB().catch(() => {});
  }

  return local;
}

// Save quiz questions and rounds directly to Database
export async function saveQuizData(data: Partial<QuizStoreData>): Promise<void> {
  const current = getLocalStore();
  const updated: QuizStoreData = {
    ...current,
    ...data,
    lastUpdated: new Date().toISOString(),
  };

  memoryStore = updated;

  // Persist directly to DB via API
  try {
    await fetch("/api/quiz/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        rounds: updated.rounds,
        questions: updated.questions,
      }),
    });
  } catch (err) {
    console.warn("API save error:", err);
  }

  // Asynchronous direct sync to Firebase Firestore
  if (db) {
    try {
      const docRef = doc(db, "quiz_data", "main");
      await setDoc(docRef, {
        rounds: updated.rounds,
        questions: updated.questions,
        lastUpdated: updated.lastUpdated,
      }, { merge: true });
    } catch (err) {
      console.warn("Firestore sync error:", err);
    }
  }
}

// Reset question bank from DB
export async function resetToSampleData(): Promise<void> {
  // Pull fresh initial question bank from Database
  const res = await fetch("/api/quiz/questions?reset=true", { cache: "no-store" }).catch(() => null);
  if (res && res.ok) {
    const data = await res.json();
    if (data.questions) {
      await saveQuizData({
        rounds: data.rounds || DEFAULT_ROUNDS,
        questions: data.questions,
      });
      return;
    }
  }
}

// Results Management
// Results Management
export function getResults(): QuizResult[] {
  const store = getLocalStore();
  return (store.results || []).sort((a, b) => {
    if (b.totalScore !== a.totalScore) {
      return b.totalScore - a.totalScore;
    }
    return new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime();
  });
}

// Fetch all live results from Firebase Database for 200+ candidates
export async function fetchResultsFromDB(): Promise<QuizResult[]> {
  try {
    const res = await fetch("/api/quiz/results", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.results)) {
        const store = getLocalStore();
        store.results = data.results;
        return data.results;
      }
    }
  } catch (err) {
    console.warn("fetchResultsFromDB error:", err);
  }

  // Direct Firestore fallback
  if (db) {
    try {
      const snap = await getDocs(collection(db, "quiz_results"));
      const results: QuizResult[] = [];
      snap.forEach((d) => {
        const item = d.data() as QuizResult;
        if (item && item.userId && !results.some((r) => r.userId === item.userId)) {
          results.push(item);
        }
      });
      results.sort((a, b) => {
        if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
        const durA = a.durationSeconds ?? (a.startedAt ? Math.round((new Date(a.submittedAt).getTime() - new Date(a.startedAt).getTime()) / 1000) : 999999);
        const durB = b.durationSeconds ?? (b.startedAt ? Math.round((new Date(b.submittedAt).getTime() - new Date(b.startedAt).getTime()) / 1000) : 999999);
        if (durA !== durB) return durA - durB;
        return new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime();
      });
      return results;
    } catch (_) {}
  }

  return getResults();
}

// Real-Time Firebase Firestore Leaderboard Subscription
export function subscribeRealtimeResults(
  callback: (results: QuizResult[]) => void
): () => void {
  if (typeof window === "undefined" || !db) {
    return () => {};
  }

  try {
    const unsub = onSnapshot(
      collection(db, "quiz_results"),
      (snap) => {
        const results: QuizResult[] = [];
        snap.forEach((d) => {
          const item = d.data() as QuizResult;
          if (item && item.userId && !results.some((r) => r.userId === item.userId)) {
            results.push(item);
          }
        });

        // Sort by total score DESC, then least duration/time taken ASC, then early timestamp ASC
        results.sort((a, b) => {
          if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
          const durA = a.durationSeconds ?? (a.startedAt ? Math.round((new Date(a.submittedAt).getTime() - new Date(a.startedAt).getTime()) / 1000) : 999999);
          const durB = b.durationSeconds ?? (b.startedAt ? Math.round((new Date(b.submittedAt).getTime() - new Date(b.startedAt).getTime()) / 1000) : 999999);
          if (durA !== durB) return durA - durB;
          return new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime();
        });

        // Cache in memory for active session
        const store = getLocalStore();
        store.results = results;

        callback(results);
      },
      (err) => {
        console.warn("Realtime leaderboard listener notice:", err);
      }
    );

    return unsub;
  } catch (err) {
    console.warn("subscribeRealtimeResults failed:", err);
    return () => {};
  }
}

export async function addResult(result: QuizResult): Promise<void> {
  const store = getLocalStore();
  const existingIdx = store.results.findIndex((r) => r.userId === result.userId || r.id === result.id);
  
  if (existingIdx >= 0) {
    store.results[existingIdx] = result;
  } else {
    store.results.push(result);
  }

  // Persist directly to Firestore when available, otherwise fallback to API route
  if (db) {
    try {
      await setDoc(doc(db, "quiz_results", result.id), result, { merge: true });
      return;
    } catch (err) {
      console.warn("Failed to persist result to Firestore:", err);
    }
  }

  try {
    await fetch("/api/quiz/results", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ result }),
    });
  } catch (e) {
    console.warn("API addResult error:", e);
  }
}

export function hasUserSubmitted(userId: string): boolean {
  if (!userId) return false;
  const store = getLocalStore();
  const res = store.results.find((r) => r.userId.toLowerCase() === userId.toLowerCase());
  if (!res) return false;
  return res.isFinalSubmitted !== false;
}

export async function checkUserSubmittedAsync(userId: string): Promise<boolean> {
  if (!userId) return false;
  if (hasUserSubmitted(userId)) return true;

  try {
    const res = await fetch(`/api/quiz/results?userId=${encodeURIComponent(userId)}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      if (data.hasSubmitted) return true;
    }
  } catch (_) {}

  if (db) {
    try {
      const q = query(collection(db, "quiz_results"), where("userId", "==", userId));
      const snap = await getDocs(q);
      let submitted = false;
      snap.forEach((d) => {
        const item = d.data() as QuizResult;
        if (item && item.isFinalSubmitted !== false) {
          submitted = true;
        }
      });
      if (submitted) return true;
    } catch (_) {}
  }

  return false;
}

export async function clearResults(): Promise<void> {
  const store = getLocalStore();
  store.results = [];

  try {
    await fetch("/api/quiz/results", { method: "DELETE" }).catch(() => {});
  } catch (_) {}

  if (db) {
    try {
      const snap = await getDocs(collection(db, "quiz_results"));
      const deletes = snap.docs.map((d) => deleteDoc(d.ref));
      await Promise.allSettled(deletes);
    } catch (err) {
      console.warn("Failed to clear Firestore quiz_results:", err);
    }
  }
}

// Client-side image resize to max 480px as requested in specifications
export async function resizeImageToMax480(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 480;
        let width = img.width;
        let height = img.height;

        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Unable to create canvas context"));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error("Image compression failed"));
            }
          },
          "image/jpeg",
          0.85
        );
      };
      img.onerror = () => reject(new Error("Failed to load image for resizing"));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error("Failed to read image file"));
    reader.readAsDataURL(file);
  });
}

// Upload image to Cloudinary (with fallback to base64 data URL)
export async function uploadImageToCloudinary(file: File): Promise<string> {
  const resizedBlob = await resizeImageToMax480(file);

  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "sylv4ldg";
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || "quiz_uploads";

  const formData = new FormData();
  formData.append("file", resizedBlob, file.name);
  formData.append("upload_preset", uploadPreset);

  try {
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: "POST",
      body: formData,
    });

    if (res.ok) {
      const data = await res.json();
      if (data.secure_url) {
        return data.secure_url;
      }
    }
  } catch (err) {
    console.warn("Cloudinary direct upload failed, trying local conversion:", err);
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.readAsDataURL(resizedBlob);
  });
}
