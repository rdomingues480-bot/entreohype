import { Platform, Pressable, type PressableProps, View } from "react-native";
import { SvgXml } from "react-native-svg";

import { cn } from "@/lib/utils";

import { Text } from "./ui/Text";

// Google's official multicolor "G"; its colors and shape must stay unchanged.
const GOOGLE_G = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>`;

const ios = Platform.OS === "ios";

interface Props extends Omit<PressableProps, "children"> {
  label: string;
}

/** Google sign-in button in Google's light and dark themes; never fill it with the brand color. */
export function GoogleSignInButton({ label, className, disabled, ...props }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      className={cn(
        "min-h-[44px] flex-row items-center justify-center rounded-control border border-[#747775] bg-[#FFFFFF] active:bg-[#F2F2F2] dark:border-[#8E918F] dark:bg-[#131314] dark:active:bg-[#2A2A2B]",
        ios ? "px-[16px]" : "px-[12px]",
        disabled ? "opacity-60" : undefined,
        className,
      )}
      {...props}
    >
      <View accessible={false} className={ios ? "mr-[12px]" : "mr-[10px]"}>
        <SvgXml xml={GOOGLE_G} width={18} height={18} />
      </View>
      <Text className="text-[14px] font-medium leading-[20px] text-[#1F1F1F] dark:text-[#E3E3E3]">{label}</Text>
    </Pressable>
  );
}
