import React, { useEffect, useRef, type ComponentRef } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';

/** Título que recebe o foco do leitor de tela sempre que `chave` muda. */
export function TituloFocavel({
  chave,
  children,
}: {
  chave: string | number;
  children: React.ReactNode;
}) {
  const ref = useRef<ComponentRef<typeof View>>(null);

  useEffect(() => {
    const titulo = ref.current;
    if (!titulo) {
      return;
    }
    if (Platform.OS === 'web') {
      titulo.focus();
    } else {
      AccessibilityInfo.sendAccessibilityEvent(titulo, 'focus');
    }
  }, [chave]);

  return (
    <View
      ref={ref}
      accessible
      accessibilityRole="header"
      tabIndex={-1}
      style={SEM_CONTORNO}
    >
      {children}
    </View>
  );
}

// O foco aqui é só para o leitor de tela: o título não é um controle.
const SEM_CONTORNO =
  Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as object) : undefined;
