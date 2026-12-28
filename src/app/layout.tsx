import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import { COR_DA_BARRA, SCRIPT_TEMA } from "@/lib/tema/config";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin", "latin-ext"],
  axes: ["opsz", "wdth"],
  variable: "--font-bricolage",
  display: "swap",
});

const figtree = Figtree({
  subsets: ["latin", "latin-ext"],
  variable: "--font-figtree",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "grana.app", template: "%s | grana.app" },
  description: "Quanto você pode gastar hoje, e quantos dias de fôlego isso compra.",
};

/** viewport-fit=cover faz env(safe-area-inset-*) funcionar no iPhone (barra de gestos). */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: COR_DA_BARRA.claro },
    { media: "(prefers-color-scheme: dark)", color: COR_DA_BARRA.escuro },
  ],
};

/**
 * Raiz comum: só documento, fontes e tokens. A moldura do app (navegação, aviso de demo, portão
 * dos dados) fica em (app)/layout.tsx; a apresentação em /sobre fica em (site) e não a carrega.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${bricolage.variable} ${figtree.variable} h-full antialiased`}
    >
      <head>
        {/* Escolha de tema antes da primeira pintura; o `data-tema` que ele põe no <html> não vem do servidor. */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className="min-h-full flex flex-col bg-fundo text-texto font-sans">{children}</body>
    </html>
  );
}
