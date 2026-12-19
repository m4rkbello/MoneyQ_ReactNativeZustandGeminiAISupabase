import { create } from "zustand";

import {
  createPin,
  loadSecurity,
  saveAutoLock,
  saveBiometric,
  syncSecurityFlags,
  wipeSecurity,
} from "@/lib/security";

type State = {
  uid: string | null; // which user the fields below belong to
  hasPin: boolean;
  biometric: boolean;
  autoLockSec: number;
  locked: boolean;
  load: (uid: string) => Promise<void>;
  reset: () => void;
  lock: () => void;
  unlock: () => void;
  /** Commit PIN (+ optional biometric) in one step, then open the app. */
  completeSetup: (pin: string, biometric: boolean) => Promise<void>;
  changePin: (pin: string) => Promise<void>;
  setBiometric: (on: boolean) => Promise<void>;
  setAutoLock: (sec: number) => Promise<void>;
  wipe: () => Promise<void>;
};

export const useSecurity = create<State>((set, get) => ({
  uid: null,
  hasPin: false,
  biometric: false,
  autoLockSec: 30,
  locked: true,

  load: async (uid) => {
    const p = await loadSecurity(uid);
    set({ uid, ...p, locked: true }); // cold start is always locked
  },
  reset: () => set({ uid: null, hasPin: false, biometric: false, locked: true }),
  lock: () => get().hasPin && set({ locked: true }),
  unlock: () => set({ locked: false }),

  completeSetup: async (pin, biometric) => {
    const { uid } = get();
    if (!uid) return;
    await createPin(uid, pin);
    await saveBiometric(uid, biometric);
    set({ hasPin: true, biometric, locked: false });
    syncSecurityFlags(uid, {
      mpin_enabled: true,
      biometric_enabled: biometric,
      pin_set_at: new Date().toISOString(),
    });
  },
  changePin: async (pin) => {
    const { uid } = get();
    if (!uid) return;
    await createPin(uid, pin);
    syncSecurityFlags(uid, { pin_set_at: new Date().toISOString() });
  },
  setBiometric: async (on) => {
    const { uid } = get();
    if (!uid) return;
    await saveBiometric(uid, on);
    set({ biometric: on });
    syncSecurityFlags(uid, { biometric_enabled: on });
  },
  setAutoLock: async (sec) => {
    const { uid } = get();
    if (!uid) return;
    await saveAutoLock(uid, sec);
    set({ autoLockSec: sec });
  },
  wipe: async () => {
    const { uid } = get();
    if (uid) await wipeSecurity(uid);
    get().reset();
  },
}));
