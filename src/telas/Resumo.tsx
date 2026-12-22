import { useState } from "react";
import { dia, hoje, reais } from "../formato";
import { Barra, Icone, SELOS, Titulo } from "../pecas";
import { destaque, explicacao, resumir, SECOES, textoDoResumo, TRILHO } from "../regras";
import { linkDoProjeto } from "../rota";
import type { Projeto } from "../tipos";

/** Cabe embaixo da parada no celular. */
const NOME_CURTO = { ideia: "Ideia", prova: "Prova", piloto: "Piloto", producao: "Produção" } as const;

export function TelaResumo({ projetos }: { projetos: readonly Projeto[] }) {
  const resumo = resumir(projetos);
  return (
    <>
      <Titulo texto="Resumo" />
      <ol className="trajeto">
        {TRILHO.map((fase) => (
          <li key={fase}>
            <a href="#/fases">
              <span className="parada">{projetos.filter((p) => p.fase === fase).length}</span>
              {NOME_CURTO[fase]}
            </a>
          </li>
        ))}
      </ol>
      <p className="guia">{destaque(resumo)}</p>
      <Copiar projetos={projetos} />

      <div className="mural">
        {SECOES.filter(([chave]) => resumo.por[chave].length > 0).map(([chave, titulo]) => (
          <section key={chave} className="quadro" data-situacao={chave}>
            <h2>
              <Icone nome={SELOS[chave].icone} />
              {titulo}
            </h2>
            <ul className="linhas">
              {resumo.por[chave].map((p) => (
                <li key={p.id}>
                  <a href={linkDoProjeto(p.id)}>
                    <span className="nome">{p.nome}</span>
                    <span className="apoio">{explicacao(p)}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section className="quadro">
          <h2>
            <Icone nome="custo" />
            Gasto com modelos
          </h2>
          <p className="valor">
            <strong>{reais(resumo.gasto)}</strong> por mês, teto de {reais(resumo.teto)}
          </p>
          <Barra valor={resumo.gasto} limite={resumo.teto} />
          <a className="ligacao" href="#/custo">
            Ver por projeto
          </a>
        </section>
      </div>
    </>
  );
}

function Copiar({ projetos }: { projetos: readonly Projeto[] }) {
  const [estado, setEstado] = useState<"parado" | "copiado" | "falhou">("parado");
  const texto = textoDoResumo(projetos, dia(hoje()));

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto);
      setEstado("copiado");
    } catch {
      setEstado("falhou");
    }
  };

  return (
    <div className="copiar">
      <button className="botao" type="button" onClick={copiar}>
        <Icone nome={estado === "copiado" ? "certo" : "copiar"} />
        <span aria-live="polite">{estado === "copiado" ? "Resumo copiado" : "Copiar para e-mail"}</span>
      </button>
      {estado === "falhou" && (
        <div className="campo">
          <label htmlFor="texto-resumo">O navegador não deixou copiar. Selecione o texto:</label>
          <textarea id="texto-resumo" readOnly rows={8} value={texto} onFocus={(evento) => evento.target.select()} />
        </div>
      )}
    </div>
  );
}
