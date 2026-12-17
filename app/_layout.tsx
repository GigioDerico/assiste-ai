import React, { useEffect, useRef, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Slot, useRouter, useSegments } from 'expo-router';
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

/** Layout raiz do Expo Router com área segura, cache de consultas, tema, sessão e guarda. */
export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <SessionProvider>
            <GuardaAutenticacao>
              <Slot />
            </GuardaAutenticacao>
          </SessionProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
