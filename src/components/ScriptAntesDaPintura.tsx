'use client';

/**
 * Script que roda enquanto o navegador lê o HTML, antes da primeira pintura. No cliente o tipo muda para o React não
 * avisar de <script> (docs do Next › Preventing flash before hydration).
 */
export function ScriptAntesDaPintura({ codigo }: { codigo: string }) {
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: codigo }}
    />
  );
}
