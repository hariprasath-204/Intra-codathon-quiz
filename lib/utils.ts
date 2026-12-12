import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateTeamId(sequenceNumber: number): string {
  const padded = String(sequenceNumber).padStart(2, "0");
  return `COD26-T${padded}`;
}

export function generateSubmissionId(): string {
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `SUB-${Date.now()}-${rand}`;
}

export function formatTimeRemaining(ms: number): {
  hours: string;
  minutes: string;
  seconds: string;
  isExpired: boolean;
} {
  if (ms <= 0) {
    return { hours: "00", minutes: "00", seconds: "00", isExpired: true };
  }
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    hours: String(hours).padStart(2, "0"),
    minutes: String(minutes).padStart(2, "0"),
    seconds: String(seconds).padStart(2, "0"),
    isExpired: false,
  };
}

export function generateTrackingId(teamId: string, participantId: string, sessionId: string): string {
  const shortSession = sessionId.slice(0, 6);
  return `ONE DAY INTRACODATHON 2k26 | ${teamId} | ${participantId} | #${shortSession}`;
}

export function normalizeCodeNewlines(code: string | undefined | null): string {
  if (!code) return "";
  let clean = code;
  if (clean.includes("\\n")) {
    clean = clean.replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n").replace(/\\t/g, "    ");
  }
  return clean;
}

export function computeLineDiff(
  originalCode: string | undefined | null,
  submittedCode: string | undefined | null
): {
  linesAdded: number;
  linesDeleted: number;
  linesModified: number;
  totalLinesChanged: number;
  submittedLOC: number;
  originalLOC: number;
} {
  const orig = normalizeCodeNewlines(originalCode || "").trimEnd();
  const sub = normalizeCodeNewlines(submittedCode || "").trimEnd();

  const origLines = orig ? orig.split("\n") : [];
  const subLines = sub ? sub.split("\n") : [];

  let identical = 0;
  const minLen = Math.min(origLines.length, subLines.length);

  for (let i = 0; i < minLen; i++) {
    if (origLines[i].trim() === subLines[i].trim()) {
      identical++;
    }
  }

  const linesModified = minLen - identical;
  const linesAdded = subLines.length > origLines.length ? subLines.length - origLines.length : 0;
  const linesDeleted = origLines.length > subLines.length ? origLines.length - origLines.length : 0;
  const totalLinesChanged = linesModified + linesAdded + linesDeleted;

  return {
    linesAdded,
    linesDeleted,
    linesModified,
    totalLinesChanged,
    submittedLOC: subLines.length,
    originalLOC: origLines.length,
  };
}

export function calculateErrorClearCount(
  passedCount: number,
  totalTests: number,
  totalErrors: number = 3,
  submittedCode?: string,
  starterCode?: string,
  errorLinesStr?: string
): {
  cleared: number;
  total: number;
  percentage: number;
} {
  // If errorLinesStr is defined (e.g. "2, 5|14, 20")
  if (errorLinesStr && errorLinesStr.trim()) {
    const errorGroups = errorLinesStr
      .split(",")
      .map((g) => g.trim())
      .filter(Boolean);
    const numErrors = errorGroups.length > 0 ? errorGroups.length : totalErrors;

    // If 100% testcases passed, all errors are 100% cleared
    if (totalTests > 0 && passedCount >= totalTests) {
      return { cleared: numErrors, total: numErrors, percentage: 100 };
    }

    if (submittedCode && starterCode && errorGroups.length > 0) {
      const origLines = starterCode.replace(/\r\n/g, "\n").split("\n");
      const subLines = submittedCode.replace(/\r\n/g, "\n").split("\n");
      let lineClearedCount = 0;

      for (const group of errorGroups) {
        // e.g. "5|14" -> alternative target lines [5, 14]
        const targetLineNums = group
          .split("|")
          .map((n) => parseInt(n.trim(), 10))
          .filter((n) => !isNaN(n) && n > 0);

        let groupModified = false;
        for (const lineNum of targetLineNums) {
          const origLineText = origLines[lineNum - 1]?.trim() || "";
          const subLineText = subLines[lineNum - 1]?.trim() || "";

          // Check if the targeted buggy line was altered/corrected
          if (origLineText !== "" && origLineText !== subLineText) {
            groupModified = true;
            break;
          }
        }

        if (groupModified) {
          lineClearedCount++;
        }
      }

      // If testcases passed, factor in both line modifications and test passes
      let effectiveCleared = lineClearedCount;
      if (passedCount === 0 && lineClearedCount > 0) {
        effectiveCleared = Math.min(lineClearedCount, Math.max(0, numErrors - 1));
      } else if (totalTests > 0) {
        const testBasedCleared = Math.round((passedCount / totalTests) * numErrors);
        effectiveCleared = Math.max(effectiveCleared, testBasedCleared);
      }

      effectiveCleared = Math.max(0, Math.min(numErrors, effectiveCleared));
      const percentage = numErrors > 0 ? Math.round((effectiveCleared / numErrors) * 100) : 0;
      return { cleared: effectiveCleared, total: numErrors, percentage };
    }

    const fallbackCleared = totalTests > 0 ? Math.round((passedCount / totalTests) * numErrors) : 0;
    return {
      cleared: Math.max(0, Math.min(numErrors, fallbackCleared)),
      total: numErrors,
      percentage: numErrors > 0 ? Math.round((fallbackCleared / numErrors) * 100) : 0,
    };
  }

  if (totalTests <= 0 || totalErrors <= 0) {
    return { cleared: 0, total: totalErrors, percentage: 0 };
  }
  if (passedCount >= totalTests) {
    return { cleared: totalErrors, total: totalErrors, percentage: 100 };
  }
  if (passedCount === 0) {
    return { cleared: 0, total: totalErrors, percentage: 0 };
  }
  // Fractional error calculation based on testcases
  const cleared = Math.max(1, Math.min(totalErrors, Math.round((passedCount / totalTests) * totalErrors)));
  const percentage = Math.round((cleared / totalErrors) * 100);
  return { cleared, total: totalErrors, percentage };
}
