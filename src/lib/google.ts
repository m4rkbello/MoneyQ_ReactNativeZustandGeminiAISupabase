import {
    GoogleSignin,
    isSuccessResponse,
} from "@react-native-google-signin/google-signin";

import { supabase } from "@/lib/supabase";

GoogleSignin.configure({
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
});

export async function signInWithGoogle() {
  await GoogleSignin.hasPlayServices();
  const res = await GoogleSignin.signIn();
  if (!isSuccessResponse(res)) return; // user cancelled
  const token = res.data.idToken;
  if (!token) throw new Error("Google did not return an ID token");
  const { error } = await supabase.auth.signInWithIdToken({
    provider: "google",
    token,
  });
  if (error) throw error;
}

export const googleSignOut = () => GoogleSignin.signOut().catch(() => {});
