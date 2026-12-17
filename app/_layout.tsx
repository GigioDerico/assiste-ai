import React, { useEffect, useRef, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque';
import { Stack, useRouter, useSegments } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SessionProvider, useSession } from '../src/dados/sessao';
import { ThemeProvider } from '../src/temas/ThemeProvider';

/** Redireciona conforme a sessão após o carregamento inicial, evitando loop de boot (E3). */
export function GuardaAutenticacao({ children }: { children: React.ReactNode }) {
  const { sessao, carregando } = useSession();
  const segmentos = useSegments();
  const router = useRouter();
  const routerRef = useRef(router);
  routerRef.current = router;

  const primeiroSegmento = segmentos[0] as string | undefined;
  const naTelaEntrar = primeiroSegmento === 'entrar';

  useEffect(() => {
    if (carregando) {
      return;
    }

    if (!sessao && !naTelaEntrar) {
      routerRef.current.replace('/entrar');
    } else if (sessao && naTelaEntrar) {
      routerRef.current.replace('/');
    }
  }, [carregando, naTelaEntrar, sessao]);

  return <>{children}</>;
}

/** Layout raiz do Expo Router com fontes, área segura, cache de consultas, tema, sessão e guarda. */
export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient());

  useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    BricolageGrotesque_700Bold,
  });

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <SessionProvider>
            <GuardaAutenticacao>
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="(abas)" />
                <Stack.Screen name="entrar" />
                <Stack.Screen name="titulo/[tipo]/[id]" />
                <Stack.Screen name="pessoa/[id]" />
                <Stack.Screen
                  name="nota/[tipo]/[id]"
                  options={{ presentation: 'modal' }}
                />
              </Stack>
            </GuardaAutenticacao>
          </SessionProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
