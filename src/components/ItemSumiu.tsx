/** Aviso curto no lugar do formulário que fechou sozinho. A região fica sempre na página, para ser anunciada. */
export function ItemSumiu({ texto }: { texto: string | false }) {
  return (
    <p role="status" className="text-[0.8125rem] font-semibold text-texto-suave empty:-mb-5">
      {texto}
    </p>
  );
}
