/** Seção do app que a apresentação destaca. */
export type ParteId = 'busca' | 'capa' | 'ranking' | 'grupos' | 'listas' | 'imdb';

export type IconeDaCapa = 'marcador' | 'olho' | 'selo' | 'projetor';

export interface Etapa {
  /** `null` nos cartões de abertura e de fim, que não destacam nada. */
  parte: ParteId | null;
  menu: string;
  rota: '/' | '/em-cartaz' | '/cineclube' | '/listas' | '/ajustes';
  titulo: string;
  /** Trechos entre `**` aparecem em negrito. */
  texto: string;
  /** Quando existe, o cartão mostra esta lista no lugar do texto corrido. */
  itens?: { icone: IconeDaCapa; texto: string }[];
}

const BOTOES_DA_CAPA: NonNullable<Etapa['itens']> = [
  { icone: 'marcador', texto: 'Guarda em Próximas atrações.' },
  { icone: 'olho', texto: 'Marca como visto e pede a nota.' },
  { icone: 'selo', texto: 'Recomenda à turma, depois de visto.' },
  { icone: 'projetor', texto: 'Mostra que você está assistindo agora.' },
];

export const ROTEIRO: Etapa[] = [
  {
    parte: 'busca',
    menu: 'Bilheteria',
    rota: '/',
    titulo: 'Busque qualquer título',
    texto:
      'Escreva o nome de um filme, de uma série ou de uma pessoa. Sem o nome, use a **Busca com filtros**. Na lista, toque na capa para abrir a página.',
  },
  {
    parte: 'capa',
    menu: 'Bilheteria',
    rota: '/',
    titulo: 'Os botões de cada capa',
    texto: BOTOES_DA_CAPA.map((item) => item.texto).join(' '),
    itens: BOTOES_DA_CAPA,
  },
  {
    parte: 'ranking',
    menu: 'Em cartaz',
    rota: '/em-cartaz',
    titulo: 'O ranking da turma',
    texto:
      'Em cartaz ordena os títulos pela quantidade de selos. Escolha entre Semana, Mês, Ano e Sempre.',
  },
  {
    parte: 'grupos',
    menu: 'Cineclube',
    rota: '/cineclube',
    titulo: 'Converse em grupo',
    texto:
      'No Cineclube ficam os seus grupos. Toque em um para abrir a conversa e escrever. Aqui você também vê quem está assistindo agora.',
  },
  {
    parte: 'listas',
    menu: 'Programação',
    rota: '/listas',
    titulo: 'Suas três listas',
    texto:
      'Sessões vistas guarda o que você já viu. Em exibição mostra o que você está vendo e em que episódio parou. Próximas atrações é o que falta ver.',
  },
  {
    parte: 'imdb',
    menu: 'Bastidores',
    rota: '/ajustes',
    titulo: 'Traga seu histórico',
    texto:
      'Em Bastidores, toque em **Importar do IMDb** e escolha o arquivo com suas notas ou listas.',
  },
];

/** Abertura, as partes do roteiro e o cartão final. */
export const ETAPAS: Etapa[] = [
  {
    parte: null,
    menu: 'Bilheteria',
    rota: '/',
    titulo: 'Conheça o Assiste Aí',
    texto:
      'Vamos mostrar o principal de cada menu. É só assistir: a apresentação passa sozinha até o final.',
  },
  ...ROTEIRO,
  {
    parte: null,
    menu: 'Bastidores',
    rota: '/ajustes',
    titulo: 'Agora é com você',
    texto: 'Para ver de novo, vá em Bastidores e toque em **Rever a apresentação**.',
  },
];

const MARCA_NEGRITO = '**';

/** Separa o texto nos trechos normais e nos marcados com `**`. */
export function partirNegrito(texto: string): { texto: string; negrito: boolean }[] {
  return texto
    .split(MARCA_NEGRITO)
    .map((trecho, indice) => ({ texto: trecho, negrito: indice % 2 === 1 }))
    .filter((trecho) => trecho.texto !== '');
}

/** Tempo para ler sem pressa: uma base e mais um pouco por letra, de 6 a 12 segundos. */
export function duracaoMs(texto: string): number {
  const letras = texto.replaceAll(MARCA_NEGRITO, '').length;
  return Math.min(12_000, Math.max(6000, 2800 + 52 * letras));
}
