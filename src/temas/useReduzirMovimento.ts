import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

type Assinante = (reduzir: boolean) => void;

// Uma só inscrição no sistema para todos os componentes: o react-native-web guarda os
// ouvintes pelo texto da função, e os `setState` de cada instância têm o mesmo texto.
const assinantes = new Set<Assinante>();
let inscricao: ReturnType<typeof AccessibilityInfo.addEventListener> | undefined;

function avisarAssinantes(reduzir: boolean) {
  assinantes.forEach((assinante) => assinante(reduzir));
}

function assinar(assinante: Assinante) {
  if (assinantes.size === 0) {
    inscricao = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      avisarAssinantes,
    );
  }
  assinantes.add(assinante);

  return () => {
    assinantes.delete(assinante);
    if (assinantes.size === 0) {
      inscricao?.remove();
      inscricao = undefined;
    }
  };
}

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

    const cancelarAssinatura = assinar(setReduzir);

    return () => {
      cancelado = true;
      cancelarAssinatura();
    };
  }, []);

  return reduzir;
}

/** Indica se a pessoa pediu ao sistema para reduzir movimento. */
export function useReduzirMovimento(): boolean {
  return usePreferenciaReduzirMovimento() ?? false;
}
