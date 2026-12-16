# Assiste Aí — Regras do Projeto

## Regras para o código servir web e app

- Telas só com componentes do React Native (`View`, `Text`, `Pressable`, `ScrollView`, `FlatList`), sem `div`, `span` nem arquivos CSS.
- Estilo só com `StyleSheet` lendo tokens do tema; nenhuma cor ou fonte escrita direto num componente.
- Nada de `window`, `document` ou `localStorage` fora de arquivos `*.web.ts`; armazenamento atrás de uma função própria que usa o armazenamento certo em cada plataforma.
- Links internos com `Link` e `router` do Expo Router; o link mágico volta pela rota `entrar` na web e pelo esquema `assisteai://` no app.
- Imagens com `expo-image`; ícones e logo com `react-native-svg`.
- Telas não chamam `fetch`: usam os hooks de `src/dados/consultas`.
- Nenhuma chave de API no app; só a URL e a chave pública (anon) do Supabase em variáveis `EXPO_PUBLIC_`.
- Regras de negócio em `src/dominio`, com teste antes de ligar na tela.
- Botões com no mínimo 44 px de altura e `accessibilityLabel` nos que só têm ícone.
