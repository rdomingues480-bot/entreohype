import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, View } from "react-native";

import { LoadFailed, SkeletonRows } from "@/components/ListStates";
import { type Noticia, NoticiaRow } from "@/components/NoticiaRow";
import { useNow } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { listNoticias } from "@/lib/api.gen";
import { FILTROS_DE_NOTICIAS } from "@/lib/editorias";
import { useTabScreenContent } from "@/lib/screen";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

export default function NoticiasScreen() {
  const content = useTabScreenContent();
  const colors = useThemeColors();
  const agora = useNow("minute");
  const [editoria, setEditoria] = useState("");
  const [itens, setItens] = useState<Noticia[] | null>(null);
  const [proximo, setProximo] = useState<number | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [puxando, setPuxando] = useState(false);
  const [maisCarregando, setMaisCarregando] = useState(false);
  const pedido = useRef(0);

  const carregar = useCallback(async (filtro: string, puxar: boolean) => {
    const id = ++pedido.current;
    if (puxar) setPuxando(true);
    try {
      const r = await listNoticias(filtro ? { editoria: filtro } : {});
      if (id !== pedido.current) return;
      setItens(r.noticias);
      setProximo(r.proximoOffset);
      setFalhou(false);
    } catch {
      if (id === pedido.current) setFalhou(true);
    } finally {
      if (id === pedido.current) setPuxando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void carregar(editoria, false);
    }, [carregar, editoria]),
  );

  const carregarMais = async () => {
    if (proximo === null || maisCarregando || !itens) return;
    const id = pedido.current;
    setMaisCarregando(true);
    try {
      const r = await listNoticias(editoria ? { editoria, offset: proximo } : { offset: proximo });
      if (id !== pedido.current) return;
      // New articles can shift the offset between pages, so drop the ones already listed.
      const vistos = new Set(itens.map((n) => n.id));
      setItens([...itens, ...r.noticias.filter((n) => !vistos.has(n.id))]);
      setProximo(r.proximoOffset);
    } catch {
      // The list stays as it is; scrolling to the end again retries.
    } finally {
      setMaisCarregando(false);
    }
  };

  const escolher = (id: string) => {
    if (id === editoria) return;
    setEditoria(id);
    setItens(null);
    setProximo(null);
    setFalhou(false);
  };

  return (
    <FlatList
      className="flex-1 bg-background"
      contentContainerStyle={content}
      data={itens ?? []}
      keyExtractor={(n) => n.id}
      renderItem={({ item }) => <NoticiaRow noticia={item} agora={agora} />}
      ItemSeparatorComponent={() => <View className="ml-margin h-hairline bg-border" />}
      onEndReached={() => void carregarMais()}
      onEndReachedThreshold={0.6}
      refreshControl={<RefreshControl refreshing={puxando} tintColor={colors.primary} onRefresh={() => void carregar(editoria, true)} />}
      ListHeaderComponent={
        <View className="gap-item pb-stack">
          <Text accessibilityRole="header" className="px-margin font-display text-[34px] leading-[40px] text-foreground">
            Notícias
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.margin, gap: space.stack }}>
            {FILTROS_DE_NOTICIAS.map((f) => {
              const selecionado = f.id === editoria;
              return (
                <Pressable
                  key={f.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: selecionado }}
                  onPress={() => escolher(f.id)}
                  className={cn("min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-inset active:opacity-80", selecionado ? "bg-primary" : "bg-secondary")}
                >
                  <Text className={cn("font-strong text-[15px]", selecionado ? "text-primary-foreground" : "text-secondary-foreground")}>{f.label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      }
      ListEmptyComponent={
        itens === null && !falhou ? (
          <SkeletonRows count={6} />
        ) : falhou ? (
          <LoadFailed what="as notícias" onRetry={() => void carregar(editoria, false)} />
        ) : (
          <View className="px-margin pt-group">
            <Text className="text-[15px] leading-[20px] text-muted-foreground">Nenhuma notícia nesta editoria ainda. Puxe a tela para baixo para atualizar.</Text>
          </View>
        )
      }
      ListFooterComponent={maisCarregando ? <ActivityIndicator color={colors.primary} style={{ paddingVertical: space.inset }} /> : undefined}
    />
  );
}
