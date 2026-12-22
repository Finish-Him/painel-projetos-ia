import { useReducer, useRef } from "react";
import { PROJETOS } from "./dados";
import { mudar, type Acao } from "./estado";
import { hoje } from "./formato";
import icone from "./icone.svg";
import { Icone, LinkExterno, Titulo, type NomeIcone } from "./pecas";
import { lerRota, useHash, useRolagem, type Tela } from "./rota";
import { TelaCusto } from "./telas/Custo";
import { TelaFases } from "./telas/Fases";
import { TelaFila } from "./telas/Fila";
import { TelaNova } from "./telas/Nova";
import { TelaProjeto } from "./telas/Projeto";
import { TelaResumo } from "./telas/Resumo";
import type { Projeto } from "./tipos";

const ABAS: readonly { tela: Tela; nome: string; icone: NomeIcone }[] = [
  { tela: "resumo", nome: "Resumo", icone: "resumo" },
  { tela: "fila", nome: "Fila", icone: "fila" },
  { tela: "fases", nome: "Fases", icone: "fases" },
  { tela: "custo", nome: "Custo", icone: "custo" },
];

export function App() {
  const [projetos, enviar] = useReducer(
    (atuais: readonly Projeto[], [acao, data]: [Acao, string]) => mudar(atuais, acao, data),
    PROJETOS,
  );
  const agir = (acao: Acao) => enviar([acao, hoje()]);

  const hash = useHash();
  const conteudo = useRef<HTMLElement>(null);
  useRolagem(hash, conteudo);

  const rota = lerRota(hash);
  const projeto = rota.tela === "projeto" ? projetos.find((p) => p.id === rota.id) : undefined;
  const naFila = rota.tela === "nova" || projeto?.fase === "ideia";
  const ativa = naFila ? "fila" : rota.tela === "projeto" ? "fases" : rota.tela;

  return (
    <>
      <header className="topo">
        <a className="marca" href="#/resumo">
          <img src={icone} alt="" width="28" height="28" />
          Painel de projetos de IA
        </a>
        <span className="ficticio">Dados fictícios</span>
        <nav className="abas" aria-label="Telas">
          {ABAS.map((aba) => (
            <a key={aba.tela} href={`#/${aba.tela}`} aria-current={aba.tela === ativa ? "page" : undefined}>
              <Icone nome={aba.icone} />
              {aba.nome}
            </a>
          ))}
        </nav>
      </header>

      <main ref={conteudo} tabIndex={-1}>
        <div className="tela" key={hash}>
          {rota.tela === "resumo" && <TelaResumo projetos={projetos} />}
          {rota.tela === "fila" && <TelaFila projetos={projetos} />}
          {rota.tela === "nova" && <TelaNova projetos={projetos} agir={agir} />}
          {rota.tela === "fases" && <TelaFases projetos={projetos} />}
          {rota.tela === "custo" && <TelaCusto projetos={projetos} agir={agir} />}
          {projeto && <TelaProjeto projeto={projeto} agir={agir} />}
          {rota.tela === "projeto" && !projeto && (
            <>
              <Titulo texto="Projeto não achado" />
              <p className="guia">Recarregar a página apaga as ideias novas.</p>
              <a className="botao" href="#/fases">
                Ver todos os projetos
              </a>
            </>
          )}
        </div>
      </main>

      <footer className="rodape">
        <p>Empresa, projetos e números inventados. Os preços dos modelos são reais. Recarregar a página volta ao começo.</p>
        <p>
          <LinkExterno para="https://github.com/Finish-Him">Moisés Costa</LinkExterno>
          <LinkExterno para="https://github.com/Finish-Him/painel-projetos-ia">Código no GitHub</LinkExterno>
        </p>
      </footer>
    </>
  );
}
