import { useEffect, useRef } from "react";
import { AppState } from "react-native";

import { useSecurity } from "@/stores/security";

/** Re-locks the app after it has been in the background longer than the user's auto-lock delay. */
export function useAppLock() {
  const left = useRef(0);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (st) => {
      const { hasPin, locked, autoLockSec, lock } = useSecurity.getState();
      if (!hasPin) return;
      if (st === "background") left.current = Date.now();
      else if (st === "active" && left.current) {
        if (!locked && Date.now() - left.current >= autoLockSec * 1000) lock();
        left.current = 0;
      }
    });
    return () => sub.remove();
  }, []);
}
