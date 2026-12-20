import type { Metadata } from 'next';

/** Título próprio da tela (WCAG 2.4.2). Fica no layout porque a página é um componente de cliente. */
export const metadata: Metadata = { title: 'Lançamentos' };

export default function Layout({ children }: LayoutProps<'/lancamentos'>) {
  return children;
}
