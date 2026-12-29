import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { readable } from "@/lib/layout";
import { space } from "@/lib/theme";

/** Padding for a tab screen's scroll content: iOS tabs inset it themselves, Android and Quick view do not. */
export function useTabScreenContent() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  return {
    ...readable,
    paddingTop: (Platform.OS === "ios" ? 0 : insets.top) + space.inset,
    paddingBottom: clearance + space.group,
  };
}
