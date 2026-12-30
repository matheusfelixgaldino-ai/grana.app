import { AbrirExemplo } from "@/components/AbrirExemplo";
import { AvisoDemo } from "@/components/AvisoDemo";
import { AvisoGravacao } from "@/components/AvisoGravacao";
import { DesfazerProvider } from "@/components/Desfazer";
import { PortaoDados } from "@/components/PortaoDados";
import { PularParaConteudo } from "@/components/PularParaConteudo";
import { NavBar } from "@/components/NavBar";

/**
 * Moldura do app (Início, Lançamentos, Ajustes). Toda rota nova do app entra neste grupo;
 * tests/app/rotas.test.ts falha se aparecer uma pasta de rota fora dos grupos.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <DesfazerProvider>
      <PortaoDados>
        {/* Ordem do Tab = ordem visual: pular → falha ao salvar → aviso de exemplo → navegação → conteúdo. */}
        <PularParaConteudo />
        <AvisoGravacao />
        <AbrirExemplo />
        <AvisoDemo />
        <NavBar />
        <div id="conteudo" tabIndex={-1} className="flex flex-1 flex-col outline-none">
          {children}
        </div>
      </PortaoDados>
    </DesfazerProvider>
  );
}
