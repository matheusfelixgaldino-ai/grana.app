import {
  Baby,
  Bike,
  BookOpen,
  Bus,
  Car,
  Coffee,
  Dumbbell,
  Gamepad2,
  Gift,
  GraduationCap,
  Heart,
  House,
  Music,
  PawPrint,
  Pill,
  Plane,
  Scissors,
  Shirt,
  ShoppingBag,
  ShoppingBasket,
  Smartphone,
  Tag,
  Ticket,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react';

/**
 * Ícones que a pessoa pode dar a uma categoria: SVG da Lucide, o mesmo conjunto do resto do app.
 * Nunca emoji (muda de aparência entre Android, iOS e Windows). O nome é o que o leitor de tela diz no seletor.
 */
export const ICONES = {
  etiqueta: { Icone: Tag, nome: 'Etiqueta' },
  talheres: { Icone: UtensilsCrossed, nome: 'Talheres' },
  cafe: { Icone: Coffee, nome: 'Café' },
  cesta: { Icone: ShoppingBasket, nome: 'Cesta de compras' },
  onibus: { Icone: Bus, nome: 'Ônibus' },
  carro: { Icone: Car, nome: 'Carro' },
  bicicleta: { Icone: Bike, nome: 'Bicicleta' },
  ingresso: { Icone: Ticket, nome: 'Ingresso' },
  videogame: { Icone: Gamepad2, nome: 'Videogame' },
  musica: { Icone: Music, nome: 'Música' },
  remedio: { Icone: Pill, nome: 'Remédio' },
  academia: { Icone: Dumbbell, nome: 'Haltere' },
  estudo: { Icone: GraduationCap, nome: 'Formatura' },
  livro: { Icone: BookOpen, nome: 'Livro' },
  sacola: { Icone: ShoppingBag, nome: 'Sacola' },
  roupa: { Icone: Shirt, nome: 'Camiseta' },
  presente: { Icone: Gift, nome: 'Presente' },
  tesoura: { Icone: Scissors, nome: 'Tesoura' },
  pata: { Icone: PawPrint, nome: 'Pata' },
  casa: { Icone: House, nome: 'Casa' },
  celular: { Icone: Smartphone, nome: 'Celular' },
  aviao: { Icone: Plane, nome: 'Avião' },
  bebe: { Icone: Baby, nome: 'Bebê' },
  coracao: { Icone: Heart, nome: 'Coração' },
} satisfies Record<string, { Icone: LucideIcon; nome: string }>;

export type ChaveIcone = keyof typeof ICONES;

/** Tons de categoria, fora das faixas de coral (alerta), menta (régua) e violeta (marca). O âmbar é a exceção aceita (DESIGN.md › The Category Rule). */
export const TONS = {
  ambar: { nome: 'Âmbar' },
  oliva: { nome: 'Oliva' },
  azul: { nome: 'Azul' },
  magenta: { nome: 'Magenta' },
  ardosia: { nome: 'Ardósia' },
} as const;

export type ChaveCor = keyof typeof TONS;

export interface Categoria {
  id: string;
  nome: string;
  icone: ChaveIcone;
  cor: ChaveCor;
  /** Orçamento por mês, em centavos, sempre maior que zero (Fase 4). Ausente: sem orçamento. */
  orcamento?: number;
}

/** "Outros" é fixa: recebe tudo o que não tem categoria e não pode ser excluída. */
export const ID_OUTROS = 'outros';

export const LIMITE_NOME = 24;

export const CATEGORIAS_INICIAIS: Categoria[] = [
  { id: 'comida', nome: 'Comida', icone: 'talheres', cor: 'ambar' },
  { id: 'mercado', nome: 'Mercado', icone: 'cesta', cor: 'oliva' },
  { id: 'transporte', nome: 'Transporte', icone: 'onibus', cor: 'azul' },
  { id: 'lazer', nome: 'Lazer', icone: 'ingresso', cor: 'magenta' },
  { id: 'saude', nome: 'Saúde', icone: 'remedio', cor: 'azul' },
  { id: 'estudos', nome: 'Estudos', icone: 'estudo', cor: 'oliva' },
  { id: 'compras', nome: 'Compras', icone: 'sacola', cor: 'magenta' },
  { id: ID_OUTROS, nome: 'Outros', icone: 'etiqueta', cor: 'ardosia' },
];
