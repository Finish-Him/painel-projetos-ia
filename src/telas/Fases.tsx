import { CartaoProjeto, Titulo } from "../pecas";
import { NOME_FASE, nota, TRILHO } from "../regras";
import type { Projeto } from "../tipos";

export function TelaFases({ projetos }: { projetos: readonly Projeto[] }) {
  const na = (fase: Projeto["fase"]) =>
    projetos.filter((p) => p.fase === fase).toSorted((a, b) => nota(b).total - nota(a).total);
  const encerrados = na("encerrado");
  return (
    <>
      <Titulo texto="Fases" />
      <p className="guia">Um projeto só muda de fase com todos os critérios cumpridos.</p>
      <ol className="linha">
        {TRILHO.map((fase) => {
          const aqui = na(fase);
          return (
            <li key={fase} className="estacao">
              <h2>
                <span className="parada">{aqui.length}</span>
                {NOME_FASE[fase]}
              </h2>
              <ul>
                {aqui.map((p) => (
                  <li key={p.id}>
                    <CartaoProjeto projeto={p} />
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
      {encerrados.length > 0 && (
        <section className="encerrados">
          <h2>Encerrados</h2>
          <ul>
            {encerrados.map((p) => (
              <li key={p.id}>
                <CartaoProjeto projeto={p} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
