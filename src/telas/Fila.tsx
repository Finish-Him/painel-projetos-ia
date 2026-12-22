import { numero } from "../formato";
import { Estado, Icone, Titulo } from "../pecas";
import { nota, PESO } from "../regras";
import { linkDoProjeto } from "../rota";
import type { Projeto } from "../tipos";

export function TelaFila({ projetos }: { projetos: readonly Projeto[] }) {
  const ideias = projetos.filter((p) => p.fase === "ideia").toSorted((a, b) => nota(b).total - nota(a).total);
  return (
    <>
      <Titulo texto="Fila" />
      <p className="guia">
        Nota de 0 a 100. Valor vale até {PESO.valor} pontos; esforço baixo e risco baixo, até {PESO.risco} cada.
      </p>
      <a className="botao" href="#/nova">
        <Icone nome="mais" />
        Nova ideia
      </a>
      {ideias.length === 0 ? (
        <p className="vazio">Nenhuma ideia na fila.</p>
      ) : (
        <ol className="fila">
          {ideias.map((p) => (
            <li key={p.id}>
              <a className="cartao" href={linkDoProjeto(p.id)}>
                <span className="nota">{numero(nota(p).total)}</span>
                <span className="nome">{p.nome}</span>
                <span className="apoio">
                  Valor {p.valor}, esforço {p.esforco}, risco {p.risco}
                </span>
                <Estado projeto={p} />
              </a>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
