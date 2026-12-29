import { View } from "react-native";

import { EditoriaChip } from "@/components/EditoriaChip";
import { Text } from "@/components/ui/Text";
import type { ListPautasOutput } from "@/lib/api.gen";

export type Pauta = ListPautasOutput["pautas"][number];

function hora(p: Pauta): string {
  if (p.diaInteiro) return "Dia todo";
  return new Date(p.inicio).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

/** One line of the schedule: when, what, which editoria, and Love's context when the site already has it. */
export function PautaRow({ pauta, quando }: { pauta: Pauta; quando?: string }) {
  return (
    <View className="flex-row gap-item px-margin py-item">
      <View className="w-[64px] pt-[2px]">
        {quando ? <Text className="font-strong text-[13px] leading-[18px] text-foreground">{quando}</Text> : null}
        <Text className="text-[13px] leading-[18px] text-muted-foreground">{hora(pauta)}</Text>
      </View>
      <View className="flex-1 gap-stack">
        <Text className="font-strong text-[17px] leading-[22px] text-foreground">{pauta.titulo}</Text>
        {pauta.contexto ? (
          <Text className="text-[15px] leading-[20px] text-muted-foreground" numberOfLines={3}>
            {pauta.contexto}
          </Text>
        ) : null}
        <EditoriaChip editoria={pauta.editoria} />
      </View>
    </View>
  );
}
