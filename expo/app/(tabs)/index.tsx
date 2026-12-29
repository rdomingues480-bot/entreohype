import { Link } from "expo-router";
import { useMemo } from "react";
import { Pressable, RefreshControl, SectionList, View } from "react-native";

import { LoadFailed, SectionTitle, SkeletonRows } from "@/components/ListStates";
import { type Noticia, NoticiaRow } from "@/components/NoticiaRow";
import { type Pauta, PautaRow } from "@/components/PautaRow";
import { useNow } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { listNoticias, listPautas } from "@/lib/api.gen";
import { chaveDoDia, dataDaChave, diasDaPauta, pautasDoDia, somarDias } from "@/lib/pautas";
import { useTabScreenContent } from "@/lib/screen";
import { signOut, useSession } from "@/lib/supabase-auth";
import { useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

type Item =
  | { tipo: "pauta"; id: string; pauta: Pauta; quando?: string }
  | { tipo: "noticia"; id: string; noticia: Noticia }
  | { tipo: "estado"; id: string; estado: "carregando" | "erro" | "vazio"; de: "pautas" | "noticias" };

const diaCurto = (chave: string) =>
  dataDaChave(chave).toLocaleDateString("pt-BR", { weekday: "short", day: "numeric" }).replace(".", "");

export default function HojeScreen() {
  const content = useTabScreenContent();
  const colors = useThemeColors();
  const agora = useNow("minute");
  const hoje = chaveDoDia(agora);
  const { session } = useSession();

  const pautas = useLoad(async () => {
    const inicio = dataDaChave(hoje);
    return listPautas({ de: inicio.toISOString(), ate: somarDias(inicio, 8).toISOString() });
  }, hoje);
  const noticias = useLoad(() => listNoticias(), "recentes");

  const sections = useMemo(() => {
    const estado = (de: "pautas" | "noticias", e: "carregando" | "erro" | "vazio"): Item => ({ tipo: "estado", id: `${de}-${e}`, estado: e, de });
    const todas = pautas.data?.pautas ?? [];
    const deHoje = pautasDoDia(todas, hoje);
    const aSeguir = todas
      .map((p) => ({ p, dia: diasDaPauta(p).find((d) => d > hoje) }))
      .filter((x): x is { p: Pauta; dia: string } => !!x.dia && !diasDaPauta(x.p).includes(hoje))
      .sort((a, b) => (a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : 0))
      .slice(0, 4);

    const pautasFalharam = pautas.failed || !!pautas.data?.erro;
    const blocoHoje: Item[] = pautas.loading
      ? [estado("pautas", "carregando")]
      : pautasFalharam && !deHoje.length
        ? [estado("pautas", "erro")]
        : deHoje.length
          ? deHoje.map((p) => ({ tipo: "pauta" as const, id: `hoje-${p.id}`, pauta: p }))
          : [estado("pautas", "vazio")];

    const blocoNoticias: Item[] = noticias.loading
      ? [estado("noticias", "carregando")]
      : noticias.failed && !noticias.data
        ? [estado("noticias", "erro")]
        : noticias.data?.noticias.length
          ? noticias.data.noticias.slice(0, 6).map((n) => ({ tipo: "noticia" as const, id: n.id, noticia: n }))
          : [estado("noticias", "vazio")];

    return [
      { title: "Pautas de hoje", data: blocoHoje },
      ...(aSeguir.length
        ? [{ title: "A seguir", data: aSeguir.map(({ p, dia }) => ({ tipo: "pauta" as const, id: `seguir-${p.id}`, pauta: p, quando: diaCurto(dia) })) }]
        : []),
      { title: "Acabou de sair", data: blocoNoticias },
    ];
  }, [pautas.data, pautas.loading, pautas.failed, noticias.data, noticias.loading, noticias.failed, hoje]);

  const total = pautas.data ? pautasDoDia(pautas.data.pautas, hoje).length : null;
  const diaDaSemana = agora.toLocaleDateString("pt-BR", { weekday: "long" });
  const semana = diaDaSemana.charAt(0).toUpperCase() + diaDaSemana.slice(1);
  const dia = agora.toLocaleDateString("pt-BR", { day: "numeric", month: "long" });

  return (
    <SectionList<Item, { title: string; data: Item[] }>
      className="flex-1 bg-background"
      contentContainerStyle={content}
      sections={sections}
      keyExtractor={(item) => item.id}
      stickySectionHeadersEnabled={false}
      refreshControl={
        <RefreshControl
          refreshing={pautas.refreshing || noticias.refreshing}
          tintColor={colors.primary}
          onRefresh={() => {
            void pautas.refresh();
            void noticias.refresh();
          }}
        />
      }
      ListHeaderComponent={
        <View className="px-margin">
          <Text className="font-brand text-[22px] leading-[30px] text-primary">Hoje no Hype</Text>
          <Text accessibilityRole="header" className="font-display text-[44px] leading-[50px] text-foreground">
            {semana}
          </Text>
          <Text className="font-display text-[28px] leading-[34px] text-muted-foreground">{dia}</Text>
          {total ? (
            <Text className="mt-stack text-[15px] leading-[20px] text-muted-foreground">
              {total === 1 ? "1 pauta na agenda" : `${total} pautas na agenda`}
            </Text>
          ) : null}
        </View>
      }
      renderSectionHeader={({ section }) => <SectionTitle>{section.title}</SectionTitle>}
      renderItem={({ item }) => {
        if (item.tipo === "pauta") return <PautaRow pauta={item.pauta} quando={item.quando} />;
        if (item.tipo === "noticia") return <NoticiaRow noticia={item.noticia} agora={agora} />;
        if (item.estado === "carregando") return <SkeletonRows count={item.de === "pautas" ? 2 : 4} />;
        if (item.estado === "erro") {
          return <LoadFailed what={item.de === "pautas" ? "as pautas da agenda" : "as notícias"} onRetry={item.de === "pautas" ? pautas.reload : noticias.reload} />;
        }
        return (
          <View className="px-margin py-item">
            <Text className="text-[15px] leading-[20px] text-muted-foreground">
              {item.de === "pautas" ? "Dia livre na agenda. Veja o que vem a seguir no cronograma." : "As notícias aparecem aqui assim que o site sincronizar as fontes."}
            </Text>
          </View>
        );
      }}
      ItemSeparatorComponent={() => <View className="ml-margin h-hairline bg-border" />}
      ListFooterComponent={
        <View className="gap-group px-margin pt-item">
          <Link href="/noticias" asChild>
            <Pressable accessibilityRole="link" className="min-h-[44px] justify-center self-start active:opacity-70">
              <Text className="font-strong text-[15px] text-primary">Ver todas as notícias</Text>
            </Pressable>
          </Link>
          <View className="gap-stack">
            {session?.user.email ? <Text className="text-[13px] leading-[18px] text-muted-foreground">Conectado como {session.user.email}</Text> : null}
            <Button variant="tinted" className="self-start" onPress={() => void signOut()}>
              Sair da conta
            </Button>
          </View>
        </View>
      }
    />
  );
}
