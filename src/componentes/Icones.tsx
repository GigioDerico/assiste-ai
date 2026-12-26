import React from 'react';
import type { ColorValue } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import type { TemaId } from '../temas/tokens';

export interface IconeProps {
  cor: ColorValue;
  tamanho?: number;
}

/** Ícone de olho usado para sinalizar títulos já assistidos. */
export function IconeOlho({ cor, tamanho = 16 }: IconeProps) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
      <Path
        d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"
        stroke={cor}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={12} cy={12} r={3} stroke={cor} strokeWidth={2} />
    </Svg>
  );
}

/** Olho riscado: esconder a senha que está à mostra. */
export function IconeOlhoFechado({ cor, tamanho = 16 }: IconeProps) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
      <Path
        d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7zM4 4l16 16"
        stroke={cor}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={12} cy={12} r={3} stroke={cor} strokeWidth={2} />
    </Svg>
  );
}

/** Ícone de marcador (bookmark) usado em Quero assistir. */
export function IconeBookmark({ cor, tamanho = 18 }: IconeProps) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 4h12a1 1 0 0 1 1 1v16l-7-4-7 4V5a1 1 0 0 1 1-1z"
        stroke={cor}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Projetor rodando: ação "Assistindo agora". */
export function IconeProjecao({ cor, tamanho = 16 }: IconeProps) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
      <Circle cx={7} cy={6} r={3} stroke={cor} strokeWidth={2} />
      <Circle cx={15} cy={6} r={3} stroke={cor} strokeWidth={2} />
      <Rect x={3} y={11} width={13} height={9} rx={2} stroke={cor} strokeWidth={2} />
      <Path d="m16 15.5 5-3v6z" stroke={cor} strokeWidth={2} strokeLinejoin="round" />
    </Svg>
  );
}

/** Ícone de porta/seta para sair do aplicativo. */
export function IconeSair({ cor, tamanho = 20 }: IconeProps) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
      <Path
        d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10"
        stroke={cor}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Ícone de pessoa usado na aba Perfil. */
export function IconeUsuario({ cor, tamanho = 22 }: IconeProps) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={8} r={4} stroke={cor} strokeWidth={2} />
      <Path
        d="M5 20c1.4-3.6 4-5.5 7-5.5s5.6 1.9 7 5.5"
        stroke={cor}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** Ícone de câmera para seleção de foto de avatar. */
export function IconeCamera({ cor, tamanho = 18 }: IconeProps) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 8.5A2.5 2.5 0 0 1 6.5 6h2l1.4-2h4.2l1.4 2h2A2.5 2.5 0 0 1 20 8.5v9A2.5 2.5 0 0 1 17.5 20h-11A2.5 2.5 0 0 1 4 17.5v-9z"
        stroke={cor}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Circle cx={12} cy={13} r={3.2} stroke={cor} strokeWidth={2} />
    </Svg>
  );
}

/** Ícone de seta voltar. */
export function IconeVoltar({ cor, tamanho = 18 }: IconeProps) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
      <Path
        d="M15 5l-7 7 7 7"
        stroke={cor}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Ícone de imagem/galeria genérico. */
export function IconeFoto({ cor, tamanho = 18 }: IconeProps) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
      <Rect x={3} y={4} width={18} height={16} rx={2.5} stroke={cor} strokeWidth={2} />
      <Circle cx={8.5} cy={9.5} r={1.5} fill={cor} />
      <Path
        d="m5.5 17 4.5-4.5 3 3 2.5-2.5 3 4"
        stroke={cor}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Ícone temático exibido nos seletores rápidos de tema da sidebar. */
export function IconeTema({
  temaId,
  cor,
  tamanho = 20,
}: {
  temaId: TemaId;
  cor: ColorValue;
  tamanho?: number;
}) {
  switch (temaId) {
    case 'romance':
      return (
        <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
          <Path
            d="M12 20.5s-7-4.5-9.2-8.7C1.2 8.7 2.8 5 6.4 5c2.1 0 3.7 1.1 4.6 2.5h2C13.9 6.1 15.5 5 17.6 5c3.6 0 5.2 3.7 3.6 6.8-2.2 4.2-9.2 8.7-9.2 8.7z"
            fill={cor}
          />
        </Svg>
      );
    case 'suspense':
      return (
        <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
          <Path
            d="M6 19.5v-8a6 6 0 0 1 12 0v8l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5z"
            stroke={cor}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <Circle cx={10} cy={11} r={1.2} fill={cor} />
          <Circle cx={14} cy={11} r={1.2} fill={cor} />
        </Svg>
      );
    case 'dica_streaming':
      return (
        <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
          <Rect x={3} y={4} width={18} height={13} rx={3} stroke={cor} strokeWidth={2} />
          <Path d="M10.5 8.5 15 10.5l-4.5 2V8.5z" fill={cor} />
          <Path d="M8.5 20h7" stroke={cor} strokeWidth={2} strokeLinecap="round" />
        </Svg>
      );
    case 'neutro':
    default:
      return (
        <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
          <Path
            d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3"
            stroke={cor}
            strokeWidth={2}
            strokeLinecap="round"
          />
          <Path
            d="M3.5 12.5A1.5 1.5 0 0 1 5 11h1a1.5 1.5 0 0 1 1.5 1.5V14h9v-1.5A1.5 1.5 0 0 1 18 11h1a1.5 1.5 0 0 1 1.5 1.5V17a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 17v-4.5z"
            stroke={cor}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <Path
            d="M6.5 18.5v2M17.5 18.5v2"
            stroke={cor}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </Svg>
      );
  }
}

/** Ícone da cadeira de diretor usado no selo e seletor do papel Diretor. */
export function IconeCadeiraDiretor({ cor, tamanho = 16 }: IconeProps) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
      <Rect
        x={6}
        y={3}
        width={12}
        height={5}
        rx={1}
        stroke={cor}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M6 3v9M18 3v9M4 12h16M7 12l10 9M17 12L7 21M4 9.5h4M16 9.5h4"
        stroke={cor}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Ícone de lápis usado para representar o papel Crítico. */
export function IconeLapis({ cor, tamanho = 20 }: IconeProps) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 20h4L19 9l-4-4L4 16z"
        stroke={cor}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="m13.5 6.5 4 4"
        stroke={cor}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Ícone de projetor de cinema usado para a Cabine de Projeção. */
export function IconeProjetor({ cor, tamanho = 22 }: IconeProps) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
      <Circle cx={6.5} cy={6} r={3} stroke={cor} strokeWidth={2} />
      <Circle cx={13.5} cy={6} r={3} stroke={cor} strokeWidth={2} />
      <Rect x={2.5} y={10} width={14} height={10} rx={2} stroke={cor} strokeWidth={2} />
      <Path
        d="m16.5 13.5 5-3v9l-5-3"
        stroke={cor}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Ícone de envelope para convites e link por e-mail. */
export function IconeEnvelope({ cor, tamanho = 18 }: IconeProps) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
      <Rect x={3} y={5} width={18} height={14} rx={2} stroke={cor} strokeWidth={2} />
      <Path
        d="m4 7 8 6 8-6"
        stroke={cor}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Ícone de lixeira usado para remover itens de uma lista. */
export function IconeLixeira({ cor, tamanho = 18 }: IconeProps) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M7 7l1 12a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1l1-12"
        stroke={cor}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M10 11v5M14 11v5" stroke={cor} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

/** Ícone de medalha com estrela e fita do Selo Assiste Aí e da tela Em cartaz. */
export function IconeSelo({ cor, tamanho = 22 }: IconeProps) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
      <Circle
        cx={12}
        cy={9}
        r={6.5}
        stroke={cor}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Path
        d="M12 5.6l1.05 2.1 2.3.33-1.67 1.62.4 2.3L12 10.86l-2.08 1.09.4-2.3-1.67-1.62 2.3-.33z"
        stroke={cor}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M8.4 14.3L7 21l5-2.6 5 2.6-1.4-6.7"
        stroke={cor}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Ícone para retrair a barra lateral no desktop. */
export function IconeRetrairMenu({ cor, tamanho = 20 }: IconeProps) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
      <Rect x={3} y={4} width={18} height={16} rx={2.5} stroke={cor} strokeWidth={2} />
      <Path d="M9 4v16" stroke={cor} strokeWidth={2} />
      <Path
        d="m16 9-3 3 3 3"
        stroke={cor}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Ícone para expandir a barra lateral no desktop. */
export function IconeExpandirMenu({ cor, tamanho = 20 }: IconeProps) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
      <Rect x={3} y={4} width={18} height={16} rx={2.5} stroke={cor} strokeWidth={2} />
      <Path d="M9 4v16" stroke={cor} strokeWidth={2} />
      <Path
        d="m13 9 3 3-3 3"
        stroke={cor}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Ícone de calendário para seleção de data no formato brasileiro. */
export function IconeCalendario({ cor, tamanho = 20 }: IconeProps) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
      <Rect x={3} y={5} width={18} height={16} rx={2.5} stroke={cor} strokeWidth={2} />
      <Path
        d="M8 3v4M16 3v4M3 10h18"
        stroke={cor}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** Ícone de claquete de cinema usado no bloco Onde assistir quando está em cartaz. */
export function IconeCinema({ cor, tamanho = 26 }: IconeProps) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
      <Rect x={3} y={9} width={18} height={12} rx={2.2} stroke={cor} strokeWidth={1.9} />
      <Path
        d="M3 9 19.5 4.6l1.1 3.7L4.1 12.7"
        stroke={cor}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M7.8 7.8 9.6 10.6M13.2 6.3l1.8 2.8"
        stroke={cor}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Path
        d="M10.4 13v4.4l4-2.2-4-2.2z"
        fill={cor}
        stroke={cor}
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Duas pessoas: aba Cineclube. */
export function IconeCineclube({ cor, tamanho = 24 }: IconeProps) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
      <Circle cx={9} cy={8} r={3.5} stroke={cor} strokeWidth={2} />
      <Path
        d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.5c1.9.9 3 3 3 5.5"
        stroke={cor}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}
