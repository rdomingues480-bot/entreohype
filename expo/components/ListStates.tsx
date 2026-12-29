import { View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";

/** Rows in the shape of what is loading. */
export function SkeletonRows({ count = 4 }: { count?: number }) {
  return (
    <View accessibilityLabel="Carregando" className="gap-inset px-margin py-item">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} className="flex-row gap-item">
          <View className="flex-1 gap-stack">
            <View className="h-[18px] w-11/12 rounded-control bg-muted" />
            <View className="h-[18px] w-8/12 rounded-control bg-muted" />
            <View className="h-[14px] w-4/12 rounded-control bg-muted" />
          </View>
          <View className="h-[84px] w-[84px] rounded-control bg-muted" />
        </View>
      ))}
    </View>
  );
}

export function LoadFailed({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <View className="items-start gap-item px-margin py-item">
      <Text className="text-[15px] leading-[20px] text-muted-foreground">Não foi possível carregar {what}. Confira a conexão e tente de novo.</Text>
      <Button variant="tinted" onPress={onRetry}>
        Tentar de novo
      </Button>
    </View>
  );
}

export function SectionTitle({ children }: { children: string }) {
  return (
    <View className="bg-background px-margin pb-stack pt-group">
      <Text accessibilityRole="header" className="font-display text-[22px] leading-[28px] text-foreground">
        {children}
      </Text>
    </View>
  );
}
