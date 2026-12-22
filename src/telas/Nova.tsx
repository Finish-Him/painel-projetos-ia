import { useState } from "react";
import { idLivre, type NovaIdeia } from "../estado";
import { Icone, Pontos, Titulo, type Agir } from "../pecas";
import { linkDoProjeto } from "../rota";
import type { Projeto } from "../tipos";

export function TelaNova({ projetos, agir }: { projetos: readonly Projeto[]; agir: Agir }) {
  const [graus, setGraus] = useState<Pick<NovaIdeia, "valor" | "esforco" | "risco">>({ valor: 3, esforco: 3, risco: 3 });

  const criar = (dados: FormData) => {
    const ler = (campo: string) => String(dados.get(campo) ?? "").trim();
    const nome = ler("nome");
    const id = idLivre(nome, projetos);
    const ideia = { ...graus, nome, area: ler("area"), problema: ler("problema"), dadoPessoal: dados.has("dadoPessoal") };
    agir({ tipo: "criar", id, ideia });
    location.hash = linkDoProjeto(id);
  };

  return (
    <>
      <a className="voltar" href="#/fila">
        <Icone nome="voltar" />
        Fila
      </a>
      <Titulo texto="Nova ideia" />
      <form
        className="colunas"
        onSubmit={(evento) => {
          evento.preventDefault();
          criar(new FormData(evento.currentTarget));
        }}
      >
        <section className="quadro">
          <div className="campo">
            <label htmlFor="nome">Nome</label>
            <input id="nome" name="nome" required maxLength={40} pattern=".*\S.*" autoComplete="off" />
          </div>
          <div className="campo">
            <label htmlFor="area">Área que vai usar</label>
            <input id="area" name="area" required maxLength={30} pattern=".*\S.*" autoComplete="off" />
          </div>
          <div className="campo">
            <label htmlFor="problema">Que problema resolve?</label>
            <textarea id="problema" name="problema" required rows={3} maxLength={200} />
          </div>
          <label className="marcar">
            <input type="checkbox" name="dadoPessoal" />
            Usa dado pessoal
          </label>
        </section>
        <div>
          <Pontos graus={graus} aoMudar={(campo, grau) => setGraus((atuais) => ({ ...atuais, [campo]: grau }))} />
          <button className="botao largo" type="submit">
            Colocar na fila
          </button>
        </div>
      </form>
    </>
  );
}
