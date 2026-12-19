# MoneyQ: MPIN + AI upgrade (setup)

## 1. Install packages
npx expo install expo-secure-store expo-local-authentication expo-crypto expo-image-picker

## 2. app.json  ("plugins" array)
["expo-local-authentication", { "faceIDPermission": "Unlock MoneyQ with Face ID" }],
["expo-image-picker", { "cameraPermission": "Scan receipts to add expenses" }],
"expo-secure-store"
(You already use Google Sign-In, so you are on a dev build. Rebuild it: `npx expo prebuild` / `eas build`.)

## 3. Database
Run supabase/migrations/0002_security_ai_features.sql in the SQL editor (safe to re-run).

## 4. Gemini free tier (Flash-Lite)
supabase secrets set GEMINI_API_KEY=<key from aistudio.google.com> GEMINI_MODEL=gemini-3.5-flash-lite AI_DAILY_LIMIT=20
supabase functions deploy generate-insights chat parse-expense scan-receipt

## 5. Flow
Google login -> (no PIN on this device) Create MPIN -> Confirm -> optional fingerprint/Face -> app.
Next opens -> Lock screen (PIN or fingerprint). Re-locks after the auto-lock delay (Settings > Security).
Forgot PIN / sign out -> PIN is wiped on this device; sign in with Google and create a new one.
