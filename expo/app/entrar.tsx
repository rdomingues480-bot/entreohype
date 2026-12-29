import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, type TextInputInstance, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { lovable, NativeSignInError } from "@/integrations/lovable";
import { readable } from "@/lib/layout";
import { signIn } from "@/lib/supabase-auth";
import { space } from "@/lib/theme";

export default function EntrarScreen() {
  const insets = useSafeAreaInsets();
  const senhaRef = useRef<TextInputInstance>(null);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const entrar = async () => {
    const limpo = email.trim().toLowerCase();
    if (!limpo || !senha) {
      setErro("Preencha o e-mail e a senha.");
      return;
    }
    setEnviando(true);
    setErro(null);
    try {
      await signIn(limpo, senha);
    } catch {
      setErro("Não foi possível entrar. Confira o e-mail e a senha, que são os mesmos do site.");
    } finally {
      setEnviando(false);
    }
  };

  const entrarComGoogle = async () => {
    setEnviando(true);
    setErro(null);
    try {
      const result = await lovable.auth.signInWithOAuth("google");
      // Closing the browser is not a failure: stay here without a message.
      if (result.error && !(result.error instanceof NativeSignInError && result.error.code === "cancelled")) {
        setErro("Não foi possível entrar com o Google. Só as contas da equipe têm acesso.");
      }
    } finally {
      setEnviando(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, flexGrow: 1, justifyContent: "center", paddingHorizontal: space.margin, paddingTop: insets.top + space.group, paddingBottom: insets.bottom + space.group }}
      >
        <Text accessibilityRole="header" className="font-brand text-[44px] leading-[54px] text-primary">
          Entre o Hype{"\n"}e a Crítica
        </Text>
        <Text className="mt-item text-[17px] leading-[22px] text-muted-foreground">Suas pautas e as notícias do dia, com a mesma conta do site.</Text>

        <View className="mt-group gap-item">
          <GoogleSignInButton label="Entrar com Google" disabled={enviando} onPress={() => void entrarComGoogle()} />
          <View className="flex-row items-center gap-item">
            <View className="h-px flex-1 bg-border" />
            <Text className="text-[13px] leading-[18px] text-muted-foreground">ou com e-mail e senha</Text>
            <View className="h-px flex-1 bg-border" />
          </View>
          <Input
            accessibilityLabel="E-mail"
            placeholder="E-mail"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="username"
            autoComplete="email"
            returnKeyType="next"
            onSubmitEditing={() => senhaRef.current?.focus()}
          />
          <Input
            ref={senhaRef}
            accessibilityLabel="Senha"
            placeholder="Senha"
            value={senha}
            onChangeText={setSenha}
            secureTextEntry
            textContentType="password"
            autoComplete="current-password"
            returnKeyType="go"
            onSubmitEditing={() => void entrar()}
          />
          {erro ? <Text className="text-[15px] leading-[20px] text-destructive">{erro}</Text> : null}
          <Button disabled={enviando} className={enviando ? "opacity-60" : undefined} onPress={() => void entrar()}>
            {enviando ? "Entrando..." : "Entrar"}
          </Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
