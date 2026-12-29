import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { estiloDaEditoria } from "@/lib/editorias";
import { cn } from "@/lib/utils";

export function EditoriaChip({ editoria }: { editoria: string }) {
  const e = estiloDaEditoria(editoria);
  return (
    <View className={cn("self-start rounded-full px-stack py-[3px]", e.chip)}>
      <Text className={cn("font-strong text-[12px] leading-[16px]", e.texto)}>{e.label}</Text>
    </View>
  );
}
