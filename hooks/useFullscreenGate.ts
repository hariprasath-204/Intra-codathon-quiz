"use client";

import { useState, useEffect, useCallback, useRef } from "react";

// Permanently block browser "Allow or block: See text and images copied to the clipboard" prompt
if (typeof window !== "undefined" && typeof navigator !== "undefined") {
  if (navigator.clipboard) {
    try {
      Object.defineProperty(navigator.clipboard, "readText", {
        value: () => Promise.resolve(""),
        writable: false,
        configurable: true,
      });
      Object.defineProperty(navigator.clipboard, "read", {
        value: () => Promise.resolve([]),
        writable: false,
        configurable: true,
      });
    } catch {
      try {
        navigator.clipboard.readText = () => Promise.resolve("");
        (navigator.clipboard as any).read = () => Promise.resolve([]);
      } catch (_) {}
    }
  }
  if (navigator.permissions && navigator.permissions.query) {
    try {
      const origQuery = navigator.permissions.query.bind(navigator.permissions);
      navigator.permissions.query = (param: any) => {
        if (param && (param.name === "clipboard-read" || param.name === "clipboard-write")) {
          return Promise.resolve({
            state: "denied",
            name: param.name,
            onchange: null,
            addEventListener: () => {},
            removeEventListener: () => {},
            dispatchEvent: () => false,
          } as any);
        }
        return origQuery(param);
      };
    } catch (_) {}
  }

  // Permanently suppress browser alerts, confirms, prompts, and popups during exam
  try {
    window.alert = () => {};
    window.confirm = () => true;
    window.prompt = () => null;
  } catch (_) {}
}

export interface UseFullscreenGateOptions {
  onViolation?: (eventType: string) => void;
  enabled?: boolean;
}

export interface UseFullscreenGateReturn {
  stage: 1 | 2;
  isFullscreen: boolean;
  isSupported: boolean;
  isBlurred: boolean;
  errorMessage: string | null;
  showOverlay: boolean;
  enterFullscreen: () => Promise<boolean>;
  releaseAll: () => void;
  setErrorMessage: (msg: string | null) => void;
}

export function useFullscreenGate({
  onViolation,
  enabled = true,
}: UseFullscreenGateOptions = {}): UseFullscreenGateReturn {
  const [stage, setStage] = useState<1 | 2>(1);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isSupported, setIsSupported] = useState<boolean>(true);
  const [isBlurred, setIsBlurred] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const stageRef = useRef<1 | 2>(1);
  stageRef.current = stage;

  const onViolationRef = useRef(onViolation);
  onViolationRef.current = onViolation;

  const isAltPressedRef = useRef(false);
  const isMetaPressedRef = useRef(false);
  const lastPrtScrTimeRef = useRef<number>(0);
  const isReleasedRef = useRef<boolean>(false);

  // Check browser API support on client mount
  useEffect(() => {
    if (typeof document === "undefined") return;
    const docEl = document.documentElement as any;
    const hasFs = !!(
      docEl.requestFullscreen ||
      docEl.webkitRequestFullscreen ||
      docEl.mozRequestFullScreen ||
      docEl.msRequestFullscreen
    );
    setIsSupported(hasFs);
  }, []);

  // Request Fullscreen and Keyboard Lock (Must be invoked directly by user gesture click)
  const enterFullscreen = useCallback(async (): Promise<boolean> => {
    isReleasedRef.current = false;
    setErrorMessage(null);
    setIsBlurred(false);
    if (typeof document === "undefined") return false;

    // If already in fullscreen, maintain state smoothly without triggering browser notification popups
    if (document.fullscreenElement) {
      setIsFullscreen(true);
      setIsBlurred(false);
      setStage(2);
      return true;
    }

    const docEl = document.documentElement as any;
    const requestFs =
      docEl.requestFullscreen ||
      docEl.webkitRequestFullscreen ||
      docEl.mozRequestFullScreen ||
      docEl.msRequestFullscreen;

    if (!requestFs) {
      setErrorMessage("Please use Google Chrome or Microsoft Edge.");
      return false;
    }

    try {
      if (!document.fullscreenElement) {
        await requestFs.call(docEl);
      }

      // Chromium Keyboard Lock API: Lock ALL keys (including Alt, Tab, Escape, Win/Meta)
      const nav = navigator as any;
      if (nav.keyboard && typeof nav.keyboard.lock === "function") {
        try {
          // Empty arguments locks ALL keys across the keyboard
          await nav.keyboard.lock();
        } catch (_) {
          try {
            await nav.keyboard.lock([
              "Escape",
              "Tab",
              "AltLeft",
              "AltRight",
              "MetaLeft",
              "MetaRight",
              "ContextMenu",
              "PrintScreen",
              "F1",
              "F2",
              "F3",
              "F4",
              "F5",
              "F6",
              "F7",
              "F8",
              "F9",
              "F10",
              "F11",
              "F12",
            ]);
          } catch (lockErr) {
            console.warn("navigator.keyboard.lock() non-fatal warning:", lockErr);
          }
        }
      }

      setIsFullscreen(true);
      setIsBlurred(false);
      setStage(2);
      return true;
    } catch (err: any) {
      console.error("Fullscreen request failed:", err);
      setErrorMessage("Please use Google Chrome or Microsoft Edge.");
      return false;
    }
  }, []);

  // Release all proctoring locks, unlock keyboard, and exit fullscreen
  const releaseAll = useCallback(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;

    // Mark released before exiting fullscreen so the resulting fullscreenchange/blur
    // events are never counted as a participant tab-switch or fullscreen-exit violation.
    isReleasedRef.current = true;
    stageRef.current = 1;
    setStage(1);
    isAltPressedRef.current = false;
    isMetaPressedRef.current = false;

    const nav = navigator as any;
    if (nav.keyboard && typeof nav.keyboard.unlock === "function") {
      try {
        nav.keyboard.unlock();
      } catch (_) {}
    }

    if (document.fullscreenElement) {
      try {
        document.exitFullscreen().catch(() => {});
      } catch (_) {}
    }

    setIsBlurred(false);
  }, []);

  // Main listener effect: ONLY block shortcut keys; ONLY increase flag when moving to another page/tab/window
  useEffect(() => {
    if (!enabled || typeof window === "undefined" || typeof document === "undefined") {
      return;
    }

    // 1. Fullscreen Change Handler (Exiting fullscreen = moving out of exam -> INCREASES FLAG)
    const handleFullscreenChange = () => {
      const activeEl =
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement;

      if (activeEl) {
        setIsFullscreen(true);
        if (stageRef.current === 1 && !isReleasedRef.current) {
          setStage(2);
        }
      } else {
        setIsFullscreen(false);
        // User exited fullscreen: increase flag value only if not programmatically released
        if (stageRef.current === 2 && !isReleasedRef.current) {
          onViolationRef.current?.("fullscreen_exit");
        }
      }
    };

    // 2. Window Blur (User switches app with Alt+Tab, Win+Shift+S snipping tool, or clicks outside)
    const handleBlur = () => {
      isAltPressedRef.current = false;
      isMetaPressedRef.current = false;

      // A. If blur was triggered by PrintScreen / Fn + PrtScr / OS screenshot overlay:
      // Completely ignore the blur event, do NOT exit fullscreen, and do NOT show violation overlay!
      if (Date.now() - lastPrtScrTimeRef.current < 3500) {
        return;
      }

      // B. If document is currently still in fullscreen element and not hidden, do not force exit
      if (document.fullscreenElement && !document.hidden) {
        return;
      }

      if (stageRef.current === 2 && !isReleasedRef.current) {
        setIsBlurred(true);
        setIsFullscreen(false);
        if (document.fullscreenElement) {
          try {
            document.exitFullscreen().catch(() => {});
          } catch (_) {}
        }
        onViolationRef.current?.("window_blur");
      }
    };

    // 3. Tab Visibility Change (User switches tabs or minimizes window)
    const handleVisibilityChange = () => {
      isAltPressedRef.current = false;
      isMetaPressedRef.current = false;

      // Ignore transient visibility changes right after PrintScreen
      if (Date.now() - lastPrtScrTimeRef.current < 2000) {
        return;
      }

      if (document.hidden && stageRef.current === 2 && !isReleasedRef.current) {
        setIsBlurred(true);
        setIsFullscreen(false);
        if (document.fullscreenElement) {
          try {
            document.exitFullscreen().catch(() => {});
          } catch (_) {}
        }
        onViolationRef.current?.("tab_switch");
      }
    };

    // 4. Window Focus
    const handleFocus = () => {
      isAltPressedRef.current = false;
      isMetaPressedRef.current = false;
    };

    // 5. Block all prohibited shortcut keys (Ctrl + any key, Alt + any key, Win + Shift + S, PrtScn, Esc, F1-F12)
    // NOTE: For shortcut keys, we ONLY block them silently without increasing the violation flag.
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key ? e.key.toUpperCase() : "";
      const isCtrl = e.ctrlKey;
      const isAlt = e.altKey || e.key === "Alt" || e.code === "AltLeft" || e.code === "AltRight";
      const isMeta =
        e.metaKey ||
        e.key === "Meta" ||
        e.key === "OS" ||
        e.key === "Command" ||
        e.code === "OSLeft" ||
        e.code === "OSRight" ||
        e.code === "MetaLeft" ||
        e.code === "MetaRight";

      if (isAlt) {
        isAltPressedRef.current = true;
      }
      if (isMeta) {
        isMetaPressedRef.current = true;
      }

      // --- A. Block ALL Ctrl + any key combinations ---
      if (isCtrl) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        return false;
      }

      // --- B. Block ALL Alt + any key combinations (Alt+Tab, Alt+F4, or single Alt) ---
      if (isAlt) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        return false;
      }

      // --- C. Block Tab key when Alt is held (Alt+Tab lock) ---
      if (e.key === "Tab" || e.code === "Tab" || e.keyCode === 9) {
        if (isAlt || isAltPressedRef.current) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          return false;
        }
      }

      // --- D. Block Win + Shift + S & ALL Meta/Windows/Command Keys ---
      if (
        isMeta ||
        isMetaPressedRef.current ||
        (e.shiftKey && (key === "S" || key === "3" || key === "4") && (isMeta || isMetaPressedRef.current || isCtrl))
      ) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        return false;
      }

      // --- E. Block Shift + S when Meta was pressed ---
      if (e.shiftKey && (key === "S" || e.code === "KeyS")) {
        if (isMeta || isMetaPressedRef.current || isCtrl || isAlt) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          return false;
        }
      }

      // --- F. Block PrintScreen (prtsrc) on keydown & ignore blur ---
      const isPrtScr =
        e.key === "PrintScreen" ||
        e.keyCode === 44 ||
        e.code === "PrintScreen" ||
        e.key === "Snapshot" ||
        e.code === "Snapshot" ||
        (isAlt && (e.key === "PrintScreen" || e.keyCode === 44));

      if (isPrtScr) {
        lastPrtScrTimeRef.current = Date.now();
        if (typeof window !== "undefined") {
          (window as any).__lastPrtScrTime = Date.now();
        }
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        return false;
      }

      // --- G. Block Escape Key completely ---
      if (e.key === "Escape" || e.keyCode === 27 || e.code === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        return false;
      }

      // --- H. Block Function keys F1 through F12 ---
      if (
        (e.keyCode >= 112 && e.keyCode <= 123) ||
        /^F([1-9]|1[0-2])$/i.test(e.key)
      ) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        return false;
      }
    };

    // 6. Block KeyUp on PrintScreen, Alt, Meta to wipe clipboard data instantly
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === "Alt" || e.code === "AltLeft" || e.code === "AltRight") {
        isAltPressedRef.current = false;
        e.preventDefault();
        e.stopPropagation();
      }

      if (
        e.key === "Meta" ||
        e.key === "OS" ||
        e.code === "OSLeft" ||
        e.code === "OSRight" ||
        e.code === "MetaLeft" ||
        e.code === "MetaRight"
      ) {
        isMetaPressedRef.current = false;
        e.preventDefault();
        e.stopPropagation();
      }

      const isPrtScrUp =
        e.key === "PrintScreen" ||
        e.keyCode === 44 ||
        e.code === "PrintScreen" ||
        e.key === "Snapshot" ||
        e.code === "Snapshot";

      if (isPrtScrUp) {
        lastPrtScrTimeRef.current = Date.now();
        if (typeof window !== "undefined") {
          (window as any).__lastPrtScrTime = Date.now();
        }
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    };

    // 7. Prevent Context Menu (Right Click Inspection) - ONLY block
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      return false;
    };

    // 8. Before Unload Warning (Blocks accidental tab/window closure)
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "Leaving the tournament will void your active exam session.";
      return "Leaving the tournament will void your active exam session.";
    };

    // 9. Block clipboard copy, cut, and paste events completely - ONLY block
    const handleClipboard = (e: ClipboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      return false;
    };

    // Register all traps with useCapture = true to intercept before children
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("keyup", handleKeyUp, true);
    window.addEventListener("copy", handleClipboard, true);
    window.addEventListener("cut", handleClipboard, true);
    window.addEventListener("paste", handleClipboard, true);
    document.addEventListener("copy", handleClipboard, true);
    document.addEventListener("cut", handleClipboard, true);
    document.addEventListener("paste", handleClipboard, true);
    window.addEventListener("contextmenu", handleContextMenu, true);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      // Remove all listeners and release traps on unmount / disable
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("keyup", handleKeyUp, true);
      window.removeEventListener("copy", handleClipboard, true);
      window.removeEventListener("cut", handleClipboard, true);
      window.removeEventListener("paste", handleClipboard, true);
      document.removeEventListener("copy", handleClipboard, true);
      document.removeEventListener("cut", handleClipboard, true);
      document.removeEventListener("paste", handleClipboard, true);
      window.removeEventListener("contextmenu", handleContextMenu, true);
      window.removeEventListener("beforeunload", handleBeforeUnload);

      // Release keyboard lock if active
      const nav = navigator as any;
      if (nav.keyboard && typeof nav.keyboard.unlock === "function") {
        try {
          nav.keyboard.unlock();
        } catch (_) {}
      }
    };
  }, [enabled]);

  // Overlay is active when candidate is in Stage 2 and (not in fullscreen OR window lost focus/blurred)
  const showOverlay = stage === 2 && (!isFullscreen || isBlurred);

  return {
    stage,
    isFullscreen,
    isSupported,
    isBlurred,
    errorMessage,
    showOverlay,
    enterFullscreen,
    releaseAll,
    setErrorMessage,
  };
}
