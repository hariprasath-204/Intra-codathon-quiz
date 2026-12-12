/**
 * Server-Authoritative Time Synchronization (NTP-style clock skew calibration)
 * 
 * Calibrates clock skew between client laptop and server:
 * offset = (serverTime + latency / 2) - clientNow
 * 
 * Calling getSyncedNow() returns the exact server-authoritative epoch timestamp in ms,
 * regardless of whether the client's laptop clock is ahead, behind, or in a different timezone.
 */

let serverClockOffsetMs = 0;
const STORAGE_KEY = "quiz_clock_offset_ms";

// Attempt to restore cached offset on initial module load
if (typeof window !== "undefined") {
  try {
    const cached = sessionStorage.getItem(STORAGE_KEY);
    if (cached && !isNaN(Number(cached))) {
      serverClockOffsetMs = Number(cached);
    }
  } catch {
    // Ignore sessionStorage errors (e.g. incognito)
  }
}

/**
 * Recalibrate clock skew against an authoritative server timestamp.
 * @param serverTimeMs Server epoch timestamp in ms
 * @param requestStartClientMs Client epoch timestamp when HTTP request started (optional for RTT compensation)
 * @returns Calibrated offset in ms
 */
export function syncWithServerTime(serverTimeMs: number, requestStartClientMs?: number): number {
  if (!serverTimeMs || isNaN(serverTimeMs) || serverTimeMs <= 0) {
    return serverClockOffsetMs;
  }

  const clientNow = Date.now();
  const latency = requestStartClientMs && requestStartClientMs <= clientNow
    ? Math.max(0, clientNow - requestStartClientMs)
    : 0;

  // Mid-point RTT approximation
  const estimatedServerNow = serverTimeMs + Math.round(latency / 2);
  serverClockOffsetMs = estimatedServerNow - clientNow;

  if (typeof window !== "undefined") {
    try {
      sessionStorage.setItem(STORAGE_KEY, String(serverClockOffsetMs));
    } catch {
      // Ignore sessionStorage errors
    }
  }

  return serverClockOffsetMs;
}

/**
 * Returns current authoritative server timestamp in ms.
 */
export function getSyncedNow(): number {
  return Date.now() + serverClockOffsetMs;
}

/**
 * Get the current clock offset in ms (positive means server is ahead of client).
 */
export function getServerClockOffset(): number {
  return serverClockOffsetMs;
}

/**
 * Calculates remaining milliseconds until target server deadline.
 */
export function getSyncedRemainingMs(deadlineAtMs: number): number {
  if (!deadlineAtMs || deadlineAtMs <= 0) return 0;
  return Math.max(0, deadlineAtMs - getSyncedNow());
}
