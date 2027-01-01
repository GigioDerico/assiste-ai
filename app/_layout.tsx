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
import { PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display';
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from '@expo-google-fonts/dm-sans';
import { Oswald_600SemiBold } from '@expo-google-fonts/oswald';
import { Montserrat_800ExtraBold } from '@expo-google-fonts/montserrat';
import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
} from '@expo-google-fonts/poppins';
import { Stack, useRouter, useSegments } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { usePerfil, useSincronizarTemaPerfil } from '../src/dados/consultas/perfil';
import { SessionProvider, useSession } from '../src/dados/sessao';
import { resolverDestino } from '../src/dominio/estreia';
import { ThemeProvider } from '../src/temas/ThemeProvider';

function SincronizadorPerfil() {
  useSincronizarTemaPerfil();
  return null;
}

/** Redireciona conforme a sessão após o carregamento inicial, evitando loop de boot (E3). */
export function GuardaAutenticacao({ children }: { children: React.ReactNode }) {
  const { sessao, carregando } = useSession();
  const segmentos = useSegments();
  const router = useRouter();
  const routerRef = useRef(router);
  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  const perfil = usePerfil();
  const destino = carregando
    ? null
    : resolverDestino(Boolean(sessao), segmentos[0] as string | undefined, perfil);

  useEffect(() => {
    if (destino) {
      routerRef.current.replace(destino);
    }
  }, [destino]);

  return <>{children}</>;
}

/** Layout raiz do Expo Router com fontes dos 4 temas, área segura, cache, tema, sessão e guarda. */
export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient());

  useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    BricolageGrotesque_700Bold,
    PlayfairDisplay_700Bold,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
    Oswald_600SemiBold,
    Montserrat_800ExtraBold,
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <SessionProvider>
            <SincronizadorPerfil />
            <GuardaAutenticacao>
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="(abas)" />
                <Stack.Screen name="entrar" />
                <Stack.Screen name="senha" />
                <Stack.Screen name="estreia" />
                <Stack.Screen name="generos" />
                <Stack.Screen name="assistindo" />
                <Stack.Screen name="importar" />
                <Stack.Screen name="grupo/[id]" />
                <Stack.Screen name="cabine" />
                <Stack.Screen name="reprise/[tipo]/[inicio]" />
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
