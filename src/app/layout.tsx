import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import { AvisoDemo } from "@/components/AvisoDemo";
import { DesfazerProvider } from "@/components/Desfazer";
import { PortaoDados } from "@/components/PortaoDados";
import { NavBar } from "@/components/NavBar";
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
  title: "grana.app",
  description: "Quanto você pode gastar hoje, e quantos dias de fôlego isso compra.",
};

/** viewport-fit=cover faz env(safe-area-inset-*) funcionar no iPhone (barra de gestos). */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F7F3FA" },
    { media: "(prefers-color-scheme: dark)", color: "#160B1C" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${bricolage.variable} ${figtree.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-fundo text-texto font-sans">
        <DesfazerProvider>
          <PortaoDados>
            <AvisoDemo />
            {children}
            <NavBar />
          </PortaoDados>
        </DesfazerProvider>
      </body>
    </html>
  );
}
