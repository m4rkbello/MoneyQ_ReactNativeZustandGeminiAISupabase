import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { useEffect } from "react";
import { Platform } from "react-native";

import { supabase } from "@/lib/supabase";

export function usePushToken(uid?: string) {
  useEffect(() => {
    if (!uid || Platform.OS === "web") return;
    (async () => {
      if (Platform.OS === "android")
        await Notifications.setNotificationChannelAsync("default", {
          name: "default",
          importance: Notifications.AndroidImportance.DEFAULT,
        });
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== "granted") return;
      const projectId =
        Constants.expoConfig?.extra?.eas?.projectId ??
        Constants.easConfig?.projectId;
      const { data: token } = await Notifications.getExpoPushTokenAsync({
        projectId,
      });
      await supabase.from("push_tokens").upsert({ token, user_id: uid });
    })().catch(() => {});
  }, [uid]);
}
