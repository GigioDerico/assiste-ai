import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** Preferência de reduzir movimento; `null` enquanto o sistema ainda não respondeu. */
export function usePreferenciaReduzirMovimento(): boolean | null {
  const [reduzir, setReduzir] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelado = false;

    AccessibilityInfo.isReduceMotionEnabled()
      .then((valor) => {
        if (!cancelado) {
          setReduzir(valor);
        }
      })
      .catch(() => {
        // Sem resposta do sistema, mantém as animações.
        if (!cancelado) {
          setReduzir(false);
        }
      });

    const inscricao = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduzir,
    );

    return () => {
      cancelado = true;
      inscricao?.remove();
    };
  }, []);

  return reduzir;
}

/** Indica se a pessoa pediu ao sistema para reduzir movimento. */
export function useReduzirMovimento(): boolean {
  return usePreferenciaReduzirMovimento() ?? false;
}
