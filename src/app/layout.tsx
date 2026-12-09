import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${bricolage.variable} ${figtree.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-fundo text-texto font-sans">
        {children}
        <NavBar />
      </body>
    </html>
  );
}
