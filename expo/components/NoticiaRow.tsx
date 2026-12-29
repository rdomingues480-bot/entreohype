import { Image } from "expo-image";
import * as WebBrowser from "expo-web-browser";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import type { ListNoticiasOutput } from "@/lib/api.gen";
import { tempoAtras } from "@/lib/pautas";
import { radius } from "@/lib/theme";

export type Noticia = ListNoticiasOutput["noticias"][number];

/** A news item; the whole row opens the article. */
export function NoticiaRow({ noticia, agora }: { noticia: Noticia; agora: Date }) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${noticia.titulo}, ${noticia.fonte}`}
      onPress={() => void WebBrowser.openBrowserAsync(noticia.url)}
      className="min-h-[44px] flex-row gap-item px-margin py-item active:bg-secondary"
    >
      <View className="flex-1 gap-inline">
        <Text className="font-strong text-[17px] leading-[22px] text-foreground" numberOfLines={3}>
          {noticia.titulo}
        </Text>
        <Text className="text-[13px] leading-[18px] text-muted-foreground" numberOfLines={1}>
          {noticia.fonte} · {tempoAtras(noticia.publicadaEm, agora)}
        </Text>
      </View>
      {noticia.imagem ? (
        <Image
          source={{ uri: noticia.imagem }}
          contentFit="cover"
          transition={200}
          accessibilityIgnoresInvertColors
          className="border-hairline border-border bg-muted"
          style={{ width: 84, height: 84, borderRadius: radius.control }}
        />
      ) : null}
    </Pressable>
  );
}
