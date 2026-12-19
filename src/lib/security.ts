import * as Crypto from "expo-crypto";
import * as LocalAuthentication from "expo-local-authentication";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import { supabase } from "@/lib/supabase";

/**
 * MPIN storage model (device-local, like a banking app):
 *  - Only a salted, iterated SHA-256 hash of the PIN is stored, inside the
 *    iOS Keychain / Android Keystore (expo-secure-store). The PIN itself and
 *    the hash NEVER go to Supabase.
 *  - Wrong-attempt lockout is enforced on the device with escalating waits;
 *    after MAX_FAILS the device PIN is wiped and the user must sign in again.
 *  - Keys include the user id, so two Google accounts on one phone never
 *    share a PIN.
 */

const ROUNDS = 400;
const FREE_TRIES = 5;
export const MAX_FAILS = 10;

const web = Platform.OS === "web";
const kv = {
  get: async (k: string): Promise<string | null> =>
    web ? (globalThis.localStorage?.getItem(k) ?? null) : SecureStore.getItemAsync(k),
  set: async (k: string, v: string) =>
    web
      ? void globalThis.localStorage?.setItem(k, v)
      : SecureStore.setItemAsync(k, v, {
          keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
        }),
  del: async (k: string) =>
    web
      ? void globalThis.localStorage?.removeItem(k)
      : SecureStore.deleteItemAsync(k),
};
const K = (uid: string, name: string) => `moneyq.${name}.${uid}`;

const hex = (b: Uint8Array) =>
  Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");

async function hashPin(pin: string, salt: string) {
  let h = `${salt}:${pin}`;
  for (let i = 0; i < ROUNDS; i++)
    h = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      `${salt}:${h}`,
    );
  return h;
}

const safeEqual = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};

export const isWeakPin = (pin: string) =>
  /^(\d)\1{5}$/.test(pin) ||
  "0123456789".includes(pin) ||
  "9876543210".includes(pin);

export type Verify =
  | { ok: true }
  | { ok: false; noPin?: boolean; wipe?: boolean; remaining?: number; waitMs?: number };

export async function createPin(uid: string, pin: string) {
  const salt = hex(await Crypto.getRandomBytesAsync(16));
  const hash = await hashPin(pin, salt);
  await kv.set(K(uid, "pin"), JSON.stringify({ salt, hash }));
  await kv.del(K(uid, "fails"));
  await kv.del(K(uid, "until"));
}

export async function getLockoutMs(uid: string) {
  const until = Number((await kv.get(K(uid, "until"))) ?? 0);
  return Math.max(0, until - Date.now());
}

export async function verifyPin(uid: string, pin: string): Promise<Verify> {
  const wait = await getLockoutMs(uid);
  if (wait > 0) return { ok: false, remaining: 0, waitMs: wait };

  const raw = await kv.get(K(uid, "pin"));
  if (!raw) return { ok: false, noPin: true };
  const rec = JSON.parse(raw) as { salt: string; hash: string };

  if (safeEqual(await hashPin(pin, rec.salt), rec.hash)) {
    await kv.del(K(uid, "fails"));
    await kv.del(K(uid, "until"));
    return { ok: true };
  }

  const fails = Number((await kv.get(K(uid, "fails"))) ?? 0) + 1;
  await kv.set(K(uid, "fails"), String(fails));
  if (fails >= MAX_FAILS) return { ok: false, wipe: true };

  let waitMs = 0;
  if (fails >= FREE_TRIES) {
    waitMs = 30_000 * 2 ** (fails - FREE_TRIES); // 30s, 60s, 2m, 4m, 8m
    await kv.set(K(uid, "until"), String(Date.now() + waitMs));
  }
  return { ok: false, remaining: Math.max(0, FREE_TRIES - fails), waitMs };
}

export async function wipeSecurity(uid: string) {
  for (const n of ["pin", "bio", "auto", "fails", "until"])
    await kv.del(K(uid, n));
}

/* ---------- biometrics ---------- */

export async function biometricInfo() {
  if (web) return { available: false, label: "Biometrics" };
  const [hw, enrolled, types] = await Promise.all([
    LocalAuthentication.hasHardwareAsync(),
    LocalAuthentication.isEnrolledAsync(),
    LocalAuthentication.supportedAuthenticationTypesAsync(),
  ]);
  const T = LocalAuthentication.AuthenticationType;
  const label = types.includes(T.FACIAL_RECOGNITION)
    ? "Face unlock"
    : types.includes(T.FINGERPRINT)
      ? "Fingerprint"
      : "Biometrics";
  return { available: hw && enrolled, label };
}

export async function promptBiometric(message = "Unlock MoneyQ") {
  try {
    const r = await LocalAuthentication.authenticateAsync({
      promptMessage: message,
      cancelLabel: "Use PIN",
      disableDeviceFallback: true, // PIN is our fallback, not the phone's
    });
    return r.success;
  } catch {
    return false;
  }
}

/* ---------- prefs ---------- */

export type SecurityPrefs = {
  hasPin: boolean;
  biometric: boolean;
  autoLockSec: number;
};

export async function loadSecurity(uid: string): Promise<SecurityPrefs> {
  const [pin, bio, auto] = await Promise.all([
    kv.get(K(uid, "pin")),
    kv.get(K(uid, "bio")),
    kv.get(K(uid, "auto")),
  ]);
  return {
    hasPin: !!pin,
    biometric: bio === "1",
    autoLockSec: auto != null ? Number(auto) : 30,
  };
}
export const saveBiometric = (uid: string, on: boolean) =>
  kv.set(K(uid, "bio"), on ? "1" : "0");
export const saveAutoLock = (uid: string, sec: number) =>
  kv.set(K(uid, "auto"), String(sec));

/** Best-effort mirror of non-secret flags (never the PIN) to Supabase. */
export async function syncSecurityFlags(
  uid: string,
  patch: { mpin_enabled?: boolean; biometric_enabled?: boolean; pin_set_at?: string },
) {
  try {
    await supabase
      .from("user_security")
      .upsert({ user_id: uid, ...patch }, { onConflict: "user_id" });
  } catch {}
}

export const fmtWait = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return s >= 60 ? `${Math.ceil(s / 60)} min` : `${s}s`;
};
