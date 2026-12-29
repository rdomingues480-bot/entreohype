import { useMemo, useState } from "react";
import { RefreshControl, SectionList, View } from "react-native";

import { LoadFailed, SkeletonRows } from "@/components/ListStates";
import { type Pauta, PautaRow } from "@/components/PautaRow";
import { SegmentedControl, useNow } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { listPautas } from "@/lib/api.gen";
import { chaveDoDia, dataDaChave, pautasDoDia, somarDias } from "@/lib/pautas";
import { useTabScreenContent } from "@/lib/screen";
import { useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

type Periodo = "7" | "30";
type Linha = { id: string; pauta: Pauta };

const PERIODOS: { value: Periodo; label: string }[] = [
  { value: "7", label: "7 dias" },
  { value: "30", label: "30 dias" },
];

export default function CronogramaScreen() {
  const content = useTabScreenContent();
  const colors = useThemeColors();
  const hoje = chaveDoDia(useNow("minute"));
  const [periodo, setPeriodo] = useState<Periodo>("7");
  const dias = Number(periodo);

  const pautas = useLoad(async () => {
    const inicio = dataDaChave(hoje);
    return listPautas({ de: inicio.toISOString(), ate: somarDias(inicio, dias).toISOString() });
  }, `${hoje}-${periodo}`);

  const sections = useMemo(() => {
    const todas = pautas.data?.pautas ?? [];
    const out: { title: string; hoje: boolean; data: Linha[] }[] = [];
    for (let i = 0; i < dias; i++) {
      const data = somarDias(dataDaChave(hoje), i);
      const chave = chaveDoDia(data);
      const doDia = pautasDoDia(todas, chave);
      if (!doDia.length) continue;
      out.push({
        title: i === 0 ? "Hoje" : i === 1 ? "Amanhã" : data.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "short" }),
        hoje: i === 0,
        data: doDia.map((p) => ({ id: `${chave}-${p.id}`, pauta: p })),
      });
    }
    return out;
  }, [pautas.data, hoje, dias]);

  const falhou = pautas.failed || !!pautas.data?.erro;

  return (
    <SectionList
      className="flex-1 bg-background"
      contentContainerStyle={content}
      sections={sections}
      keyExtractor={(item) => item.id}
      stickySectionHeadersEnabled={false}
      refreshControl={<RefreshControl refreshing={pautas.refreshing} tintColor={colors.primary} onRefresh={() => void pautas.refresh()} />}
      ListHeaderComponent={
        <View className="gap-inset px-margin pb-stack">
          <Text accessibilityRole="header" className="font-display text-[34px] leading-[40px] text-foreground">
            Cronograma
          </Text>
          <SegmentedControl options={PERIODOS} value={periodo} onChange={setPeriodo} />
        </View>
      }
      renderSectionHeader={({ section }) => (
        <View className="bg-background px-margin pb-inline pt-group">
          <Text accessibilityRole="header" className={section.hoje ? "font-display text-[22px] capitalize leading-[28px] text-primary" : "font-display text-[22px] capitalize leading-[28px] text-foreground"}>
            {section.title}
          </Text>
        </View>
      )}
      renderItem={({ item }) => <PautaRow pauta={item.pauta} />}
      ItemSeparatorComponent={() => <View className="ml-margin h-hairline bg-border" />}
      ListEmptyComponent={
        pautas.loading ? (
          <SkeletonRows count={5} />
        ) : falhou ? (
          <LoadFailed what="as pautas da agenda" onRetry={pautas.reload} />
        ) : (
          <View className="px-margin pt-group">
            <Text className="text-[15px] leading-[20px] text-muted-foreground">
              Nenhuma pauta nos próximos {dias} dias. O que você marcar na Google Agenda ou no site aparece aqui.
            </Text>
          </View>
        )
      }
    />
  );
}
