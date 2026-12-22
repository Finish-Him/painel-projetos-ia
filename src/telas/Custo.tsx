import { useState } from "react";
import { cotacao, dia, preco, reais } from "../formato";
import { Barra, EscolherModelo, LinkExterno, Titulo, type Agir } from "../pecas";
import { DOLAR, MODELOS, PRECOS } from "../precos";
import { custoMensal, gastando, NOME_FASE, resumir } from "../regras";
import type { Projeto } from "../tipos";

export function TelaCusto({ projetos, agir }: { projetos: readonly Projeto[]; agir: Agir }) {
  const { gasto, teto } = resumir(projetos);
  // A ordem fica parada enquanto a tela está aberta: a linha não foge de quem está mexendo nela.
  const [ordem] = useState(() =>
    projetos
      .filter(gastando)
      .toSorted((a, b) => custoMensal(b.uso) - custoMensal(a.uso))
      .map((p) => p.id),
  );
  const linhas = ordem.flatMap((id) => projetos.find((p) => p.id === id) ?? []);

  return (
    <>
      <Titulo texto="Custo" />
      <p className="valor grande">
        <strong>{reais(gasto)}</strong> por mês, teto de {reais(teto)}
      </p>
      <Barra valor={gasto} limite={teto} />

      <ul className="gastos">
        {linhas.map((p) => (
          <li key={p.id}>
            <details className="quadro">
              <summary>
                <span className="nome">{p.nome}</span>
                <span className="numero">
                  <strong>{reais(custoMensal(p.uso))}</strong> de {reais(p.uso.tetoMensal)}
                </span>
                <Barra valor={custoMensal(p.uso)} limite={p.uso.tetoMensal} />
                <span className="apoio">
                  {NOME_FASE[p.fase]}, {MODELOS.find((m) => m.id === p.uso.modelo)?.nome}
                </span>
              </summary>
              <EscolherModelo projeto={p} agir={agir} />
            </details>
          </li>
        ))}
      </ul>

      <section className="quadro precos">
        <h2>Preços usados na conta</h2>
        <table>
          <caption className="apoio">US$ por milhão de tokens</caption>
          <thead>
            <tr>
              <th scope="col">Modelo</th>
              <th scope="col">Entrada</th>
              <th scope="col">Saída</th>
            </tr>
          </thead>
          <tbody>
            {MODELOS.map((m) => (
              <tr key={m.id}>
                <th scope="row">{m.nome}</th>
                <td>{preco(m.entrada)}</td>
                <td>{preco(m.saida)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="apoio">
          <LinkExterno para={PRECOS.fonte}>OpenRouter</LinkExterno>, {dia(PRECOS.data)}. Dólar a {cotacao(DOLAR.valor)},{" "}
          <LinkExterno para={DOLAR.fonte}>PTAX</LinkExterno> de {dia(DOLAR.data)}.
        </p>
      </section>
    </>
  );
}
