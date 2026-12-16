import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { supabase } from "./supabase";

/** Saves this device's Expo push token into public.push_tokens. */
export async function registerPushToken() {
  try {
    if (Platform.OS === "web" || !Device.isDevice) return;
    const { status: existing } = await Notifications.getPermissionsAsync();
    let status = existing;
    if (existing !== "granted")
      status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== "granted") return;
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      Constants.easConfig?.projectId;
    const { data: token } = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined,
    );
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("push_tokens").upsert({ token, user_id: user.id });
  } catch (e) {
    console.log("push registration skipped", e);
  }
}
