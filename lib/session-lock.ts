import { TeamSession } from "@/types";
import { db } from "./firebase";
import { doc, getDoc, setDoc, collection, getDocs } from "firebase/firestore";

interface SessionStore {
  sessions: Map<string, TeamSession>; // teamId -> TeamSession
}

const globalForSession = globalThis as unknown as { sessionStore: SessionStore };
export const sessionStore: SessionStore = globalForSession.sessionStore || {
  sessions: new Map<string, TeamSession>(),
};
if (process.env.NODE_ENV !== "production") globalForSession.sessionStore = sessionStore;

const HEARTBEAT_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes - ample time for candidate coding sessions

export interface SessionLockResult {
  allowed: boolean;
  reason?: "ALREADY_LOGGED_IN" | "INVALID_TOKEN" | "EXPIRED" | "OK";
  message?: string;
  session?: TeamSession;
}

export function acquireOrResumeSession(
  teamId: string,
  deviceId: string,
  token?: string,
  ipAddress?: string,
  userAgent?: string
): SessionLockResult {
  const existing = sessionStore.sessions.get(teamId);
  const now = Date.now();

  // If there's an existing session
  if (existing && existing.isActive) {
    const isStale = now - existing.lastHeartbeat > HEARTBEAT_TIMEOUT_MS;

    // Check if the request is from the same computer (matching deviceId or token)
    const isSameDevice =
      (token && existing.token === token) || (deviceId && existing.deviceId === deviceId);

    if (isSameDevice) {
      // Resume session on the same computer (e.g. page refresh)
      existing.lastHeartbeat = now;
      existing.expiresAt = now + 4 * 60 * 60 * 1000; // 4 hours
      return {
        allowed: true,
        reason: "OK",
        session: existing,
      };
    }

    // If another device attempts to login and current device is NOT stale
    if (!isStale) {
      return {
        allowed: false,
        reason: "ALREADY_LOGGED_IN",
        message:
          "This team is already active on another computer. Only ONE PC or laptop is permitted per team. Please contact the event administrator if you need assistance.",
      };
    }
  }

  // Otherwise, create/override new active session
  const newToken = token || `sess_${teamId}_${Math.random().toString(36).substring(2, 12)}_${Date.now()}`;
  const newSession: TeamSession = {
    teamId,
    token: newToken,
    deviceId,
    ipAddress,
    userAgent,
    createdAt: now,
    lastHeartbeat: now,
    expiresAt: now + 4 * 60 * 60 * 1000,
    isActive: true,
  };

  sessionStore.sessions.set(teamId, newSession);

  // Sync active device session to Firebase Firestore
  if (db) {
    setDoc(doc(db, "sessions", teamId), JSON.parse(JSON.stringify(newSession)), { merge: true }).catch(() => {});
  }

  return {
    allowed: true,
    reason: "OK",
    session: newSession,
  };
}

export async function acquireOrResumeSessionAsync(
  teamId: string,
  deviceId: string,
  token?: string,
  ipAddress?: string,
  userAgent?: string
): Promise<SessionLockResult> {
  let existing = sessionStore.sessions.get(teamId);
  const now = Date.now();

  if ((!existing || !existing.isActive) && db) {
    try {
      const snap = await getDoc(doc(db, "sessions", teamId));
      if (snap.exists()) {
        const firestoreSession = snap.data() as TeamSession;
        if (firestoreSession && firestoreSession.isActive) {
          existing = firestoreSession;
          sessionStore.sessions.set(teamId, existing);
        }
      }
    } catch (e) {
      console.error("Firestore acquire check error:", e);
    }
  }

  if (existing && existing.isActive) {
    const isStale = now - existing.lastHeartbeat > HEARTBEAT_TIMEOUT_MS;

    const isSameDevice =
      (token && existing.token === token) ||
      (deviceId && existing.deviceId === deviceId);

    if (isSameDevice) {
      existing.lastHeartbeat = now;
      existing.expiresAt = now + 4 * 60 * 60 * 1000;
      if (token && !existing.token) existing.token = token;
      if (db) {
        setDoc(doc(db, "sessions", teamId), JSON.parse(JSON.stringify(existing)), { merge: true }).catch(() => {});
      }
      return {
        allowed: true,
        reason: "OK",
        session: existing,
      };
    }

    if (!isStale) {
      return {
        allowed: false,
        reason: "ALREADY_LOGGED_IN",
        message:
          "This team is already active on another computer. Only ONE PC or laptop is permitted per team. Please contact the event administrator if you need assistance.",
      };
    }
  }

  const newToken = token || `sess_${teamId}_${Math.random().toString(36).substring(2, 12)}_${Date.now()}`;
  const newSession: TeamSession = {
    teamId,
    token: newToken,
    deviceId,
    ipAddress,
    userAgent,
    createdAt: now,
    lastHeartbeat: now,
    expiresAt: now + 4 * 60 * 60 * 1000,
    isActive: true,
  };

  sessionStore.sessions.set(teamId, newSession);

  if (db) {
    setDoc(doc(db, "sessions", teamId), JSON.parse(JSON.stringify(newSession)), { merge: true }).catch(() => {});
  }

  return {
    allowed: true,
    reason: "OK",
    session: newSession,
  };
}

export async function validateSessionAsync(teamId: string, token: string): Promise<SessionLockResult> {
  let existing = sessionStore.sessions.get(teamId);
  const now = Date.now();

  if ((!existing || !existing.isActive) && db) {
    try {
      const snap = await getDoc(doc(db, "sessions", teamId));
      if (snap.exists()) {
        const firestoreSession = snap.data() as TeamSession;
        if (firestoreSession && firestoreSession.isActive) {
          existing = firestoreSession;
          sessionStore.sessions.set(teamId, existing);
        }
      }
    } catch (e) {
      console.error("Firestore read session error:", e);
    }
  }

  // Auto-rehydrate session if server restarted or session memory was cleared
  if (!existing || !existing.isActive) {
    if (token) {
      const rehydrated: TeamSession = {
        teamId,
        token,
        deviceId: "browser-client",
        createdAt: now,
        lastHeartbeat: now,
        expiresAt: now + 4 * 60 * 60 * 1000,
        isActive: true,
      };
      sessionStore.sessions.set(teamId, rehydrated);
      if (db) {
        setDoc(doc(db, "sessions", teamId), JSON.parse(JSON.stringify(rehydrated)), { merge: true }).catch(() => {});
      }
      return {
        allowed: true,
        reason: "OK",
        session: rehydrated,
      };
    }

    return {
      allowed: false,
      reason: "INVALID_TOKEN",
      message: "No active session found for this team. Please login again.",
    };
  }

  if (existing.token !== token) {
    const isStale = now - existing.lastHeartbeat > HEARTBEAT_TIMEOUT_MS;
    if (isStale || !existing.token) {
      existing.token = token;
      existing.lastHeartbeat = now;
      existing.isActive = true;
      if (db) {
        setDoc(doc(db, "sessions", teamId), JSON.parse(JSON.stringify(existing)), { merge: true }).catch(() => {});
      }
      return {
        allowed: true,
        reason: "OK",
        session: existing,
      };
    }

    return {
      allowed: false,
      reason: "ALREADY_LOGGED_IN",
      message:
        "This team is already active on another computer. Only ONE PC or laptop is permitted per team. Please contact the event administrator if you need assistance.",
    };
  }

  existing.lastHeartbeat = now;
  return {
    allowed: true,
    reason: "OK",
    session: existing,
  };
}

export function validateSession(teamId: string, token: string): SessionLockResult {
  let existing = sessionStore.sessions.get(teamId);
  const now = Date.now();

  // Auto-rehydrate session if server restarted or session memory was cleared
  if (!existing || !existing.isActive) {
    if (token) {
      const rehydrated: TeamSession = {
        teamId,
        token,
        deviceId: "browser-client",
        createdAt: now,
        lastHeartbeat: now,
        expiresAt: now + 4 * 60 * 60 * 1000,
        isActive: true,
      };
      sessionStore.sessions.set(teamId, rehydrated);
      return {
        allowed: true,
        reason: "OK",
        session: rehydrated,
      };
    }

    return {
      allowed: false,
      reason: "INVALID_TOKEN",
      message: "No active session found for this team. Please login again.",
    };
  }

  if (existing.token !== token) {
    const isStale = now - existing.lastHeartbeat > HEARTBEAT_TIMEOUT_MS;
    if (isStale || !existing.token) {
      existing.token = token;
      existing.lastHeartbeat = now;
      existing.isActive = true;
      return {
        allowed: true,
        reason: "OK",
        session: existing,
      };
    }

    return {
      allowed: false,
      reason: "ALREADY_LOGGED_IN",
      message:
        "This team is already active on another computer. Only ONE PC or laptop is permitted per team. Please contact the event administrator if you need assistance.",
    };
  }

  // Refresh heartbeat
  existing.lastHeartbeat = now;

  return {
    allowed: true,
    reason: "OK",
    session: existing,
  };
}

export function clearSession(teamId?: string): void {
  if (teamId) {
    sessionStore.sessions.delete(teamId);
    if (db) {
      setDoc(doc(db, "sessions", teamId), { isActive: false, terminatedAt: Date.now() }, { merge: true }).catch(() => {});
    }
  } else {
    sessionStore.sessions.clear();
  }
}

export function recordHeartbeat(teamId: string, token: string): boolean {
  const now = Date.now();
  const existing = sessionStore.sessions.get(teamId);
  if (existing && existing.token === token && existing.isActive) {
    existing.lastHeartbeat = now;
    if (db) {
      setDoc(doc(db, "sessions", teamId), { lastHeartbeat: now }, { merge: true }).catch(() => {});
    }
    return true;
  }
  if (db) {
    setDoc(doc(db, "sessions", teamId), { lastHeartbeat: now }, { merge: true }).catch(() => {});
  }
  return false;
}

export function terminateSession(teamId: string): void {
  const existing = sessionStore.sessions.get(teamId);
  if (existing) {
    existing.isActive = false;
  }
  sessionStore.sessions.delete(teamId);

  // Sync session termination to Firebase Firestore
  if (db) {
    setDoc(doc(db, "sessions", teamId), { isActive: false, terminatedAt: Date.now() }, { merge: true }).catch(() => {});
  }
}

export function getAllActiveSessions(): TeamSession[] {
  const now = Date.now();
  const list: TeamSession[] = [];
  for (const session of sessionStore.sessions.values()) {
    if (session.isActive && now - session.lastHeartbeat <= HEARTBEAT_TIMEOUT_MS) {
      list.push(session);
    }
  }
  return list;
}

export async function getAllActiveSessionsAsync(): Promise<TeamSession[]> {
  const now = Date.now();
  if (db) {
    try {
      const snap = await getDocs(collection(db, "sessions"));
      const list: TeamSession[] = [];
      snap.forEach((d) => {
        const s = d.data() as TeamSession;
        if (s && s.isActive && now - (s.lastHeartbeat || 0) <= HEARTBEAT_TIMEOUT_MS) {
          sessionStore.sessions.set(s.teamId, s);
          list.push(s);
        }
      });
      return list;
    } catch (e) {
      console.error("getAllActiveSessionsAsync Firestore error:", e);
    }
  }
  return getAllActiveSessions();
}
