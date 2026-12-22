import { useState, type ReactNode } from "react";
import { dia, medida, reais } from "../formato";
import { Barra, CampoNumero, EscolherModelo, Icone, Pontos, Selo, Titulo, type Agir } from "../pecas";
import {
  bateuMeta,
  COM_ARTIGO,
  criterios,
  custoMensal,
  faltando,
  NOME_FASE,
  proximaFase,
  situacao,
  type CriterioAvaliado,
  type Destino,
} from "../regras";
import type { Metrica, Projeto } from "../tipos";

interface Props {
  projeto: Projeto;
  agir: Agir;
}

export function TelaProjeto({ projeto, agir }: Props) {
  const destino = proximaFase(projeto.fase);
  const ideia = projeto.fase === "ideia";
  return (
    <>
      <a className="voltar" href={ideia ? "#/fila" : "#/fases"}>
        <Icone nome="voltar" />
        {ideia ? "Fila" : "Fases"}
      </a>
      <Titulo texto={projeto.nome} />
      <p className="guia">{projeto.problema}</p>
      <p className="etiquetas">
        <Selo projeto={projeto} />
        <span>{projeto.area}</span>
        {projeto.dadoPessoal && <span>Usa dado pessoal</span>}
      </p>

      <div className="colunas">
        <div>
          {destino && <Passagem projeto={projeto} agir={agir} destino={destino} />}
          {projeto.fase === "producao" && <Resultado projeto={projeto} agir={agir} />}
          {projeto.encerramento && (
            <section className="quadro">
              <h2>Por que parou</h2>
              <p>{projeto.encerramento}</p>
            </section>
          )}
        </div>
        <div>
          {ideia && (
            <Pontos graus={projeto} aoMudar={(campo, grau) => agir({ tipo: "pontuar", id: projeto.id, campo, grau })} />
          )}
          {projeto.fase === "producao" && (
            <section className="quadro">
              <h2>Custo</h2>
              <p className="valor">
                <strong>{reais(custoMensal(projeto.uso))}</strong> por mês, teto de {reais(projeto.uso.tetoMensal)}
              </p>
              <Barra valor={custoMensal(projeto.uso)} limite={projeto.uso.tetoMensal} />
              <Abrir texto="Comparar modelos">
                <EscolherModelo projeto={projeto} agir={agir} />
              </Abrir>
            </section>
          )}
          <section className="quadro">
            <h2>Histórico</h2>
            <ol className="historico">
              {projeto.historico.toReversed().map((evento, posicao) => (
                <li key={projeto.historico.length - posicao}>
                  <time dateTime={evento.data}>{dia(evento.data)}</time>
                  {evento.texto}
                </li>
              ))}
            </ol>
            {projeto.fase !== "encerrado" && <Encerrar projeto={projeto} agir={agir} />}
          </section>
        </div>
      </div>
    </>
  );
}

function Abrir({ texto, children }: { texto: string; children: ReactNode }) {
  return (
    <details className="abrir">
      <summary>{texto}</summary>
      {children}
    </details>
  );
}

function Passagem({ projeto, agir, destino }: Props & { destino: Destino }) {
  return (
    <section className="quadro">
      <Cancela projeto={projeto} destino={destino} />
      <ul className="criterios">
        {criterios(projeto).map((c) => (
          <li key={c.id}>
            {c.conta ? <Calculado criterio={c} projeto={projeto} agir={agir} /> : <Marcavel criterio={c} projeto={projeto} agir={agir} />}
          </li>
        ))}
      </ul>
      <button
        className="botao largo"
        type="button"
        disabled={situacao(projeto) !== "pronto"}
        onClick={() => agir({ tipo: "avancar", id: projeto.id })}
      >
        Ir para {COM_ARTIGO[destino]}
      </button>
    </section>
  );
}

/** A cancela entre duas estações. Sobe quando o último critério é cumprido. */
function Cancela({ projeto, destino }: { projeto: Projeto; destino: Destino }) {
  const faltam = faltando(projeto).length;
  return (
    <div className="cancela" data-situacao={situacao(projeto)}>
      <svg viewBox="0 -8 320 104" aria-hidden="true">
        <path className="via" d="M28 78h132" />
        <path className="via adiante" d="M160 78h132" />
        <circle className="parada cheia" cx="28" cy="78" r="12" />
        <circle className="parada" cx="292" cy="78" r="12" />
        <g className="braco">
          <path className="haste" d="M160 46h82" />
          <path className="faixas" d="M182 46h55" />
        </g>
        <rect className="caixa" x="145" y="31" width="30" height="61" rx="7" />
        <circle className="eixo" cx="160" cy="46" r="5" />
      </svg>
      <p>
        <span>{NOME_FASE[projeto.fase]}</span>
        <strong aria-live="polite">{faltam === 0 ? "Liberado" : faltam === 1 ? "Falta 1" : `Faltam ${faltam}`}</strong>
        <span>{NOME_FASE[destino]}</span>
      </p>
    </div>
  );
}

function Marcavel({ criterio, projeto, agir }: Props & { criterio: CriterioAvaliado }) {
  return (
    <label className="criterio">
      <input
        type="checkbox"
        checked={criterio.feito}
        onChange={() => agir({ tipo: "marcar", id: projeto.id, criterio: criterio.id })}
      />
      <span>
        {criterio.texto}
        {criterio.lei && <span className="apoio">{criterio.lei}</span>}
      </span>
    </label>
  );
}

function Calculado({ criterio, projeto, agir }: Props & { criterio: CriterioAvaliado }) {
  const { metrica } = projeto;
  return (
    <div className="criterio">
      <span className="sinal" data-situacao={criterio.feito ? "estavel" : criterio.trava ? "travado" : "andamento"}>
        <Icone nome={criterio.feito ? "certo" : criterio.trava ? "alerta" : "relogio"} />
        <span className="so-leitor">{criterio.feito ? "Cumprido:" : "Falta:"}</span>
      </span>
      <div>
        {criterio.texto}
        <span className="apoio">{criterio.detalhe}</span>
        {criterio.conta === "definida" && !metrica && (
          <Abrir texto="Definir a métrica">
            <DefinirMetrica projeto={projeto} agir={agir} />
          </Abrir>
        )}
        {criterio.conta === "meta" && metrica && <Medir key={metrica.medido} metrica={metrica} projeto={projeto} agir={agir} />}
        {criterio.conta === "custo" && (
          <Abrir texto="Comparar modelos">
            <EscolherModelo projeto={projeto} agir={agir} />
          </Abrir>
        )}
      </div>
    </div>
  );
}

function Medir({ metrica, projeto, agir }: Props & { metrica: Metrica }) {
  const [medido, setMedido] = useState<number | null>(null);
  return (
    <Abrir texto="Registrar medida">
      <form
        className="formulario"
        onSubmit={(evento) => {
          evento.preventDefault();
          if (medido !== null) agir({ tipo: "medir", id: projeto.id, medido });
        }}
      >
        <CampoNumero rotulo={`${metrica.nome} (${metrica.unidade})`} aoMudar={setMedido} />
        <button className="botao leve" type="submit">
          Registrar
        </button>
      </form>
    </Abrir>
  );
}

function DefinirMetrica({ projeto, agir }: Props) {
  const [antes, setAntes] = useState<number | null>(null);
  const [meta, setMeta] = useState<number | null>(null);
  return (
    <form
      className="formulario"
      onSubmit={(evento) => {
        evento.preventDefault();
        const dados = new FormData(evento.currentTarget);
        const nome = String(dados.get("metrica") ?? "").trim();
        const unidade = String(dados.get("unidade") ?? "").trim();
        if (antes !== null && meta !== null) agir({ tipo: "definir", id: projeto.id, metrica: { nome, unidade, antes, meta } });
      }}
    >
      <div className="campo">
        <label htmlFor="metrica">O que medir</label>
        <input id="metrica" name="metrica" required maxLength={40} pattern=".*\S.*" autoComplete="off" />
      </div>
      <div className="campo">
        <label htmlFor="unidade">Unidade (min, %, dias)</label>
        <input id="unidade" name="unidade" required maxLength={12} pattern=".*\S.*" autoComplete="off" />
      </div>
      <div className="dupla">
        <CampoNumero rotulo="Valor de hoje" aoMudar={setAntes} />
        <CampoNumero rotulo="Meta" aoMudar={setMeta} />
      </div>
      <button className="botao leve" type="submit">
        Definir
      </button>
    </form>
  );
}

/** Em produção: antes e depois, contra a meta. */
function Resultado({ projeto, agir }: Props) {
  const { metrica } = projeto;
  if (!metrica) return null;
  const bateu = bateuMeta(metrica);
  return (
    <section className="quadro resultado" data-situacao={bateu === true ? "estavel" : "atencao"}>
      <h2>{metrica.nome}</h2>
      <dl>
        <div>
          <dt>Antes</dt>
          <dd>{medida(metrica.antes, metrica.unidade)}</dd>
        </div>
        <div>
          <dt>Agora</dt>
          <dd>{metrica.medido === null ? "Falta medir" : medida(metrica.medido, metrica.unidade)}</dd>
        </div>
        <div>
          <dt>Meta</dt>
          <dd>{medida(metrica.meta, metrica.unidade)}</dd>
        </div>
      </dl>
      <Medir key={metrica.medido} metrica={metrica} projeto={projeto} agir={agir} />
    </section>
  );
}

function Encerrar({ projeto, agir }: Props) {
  return (
    <Abrir texto="Encerrar projeto">
      <form
        className="formulario"
        onSubmit={(evento) => {
          evento.preventDefault();
          agir({ tipo: "encerrar", id: projeto.id, motivo: String(new FormData(evento.currentTarget).get("motivo") ?? "") });
        }}
      >
        <div className="campo">
          <label htmlFor="motivo">Por que parar?</label>
          <textarea id="motivo" name="motivo" required rows={3} maxLength={200} />
        </div>
        <button className="botao leve" type="submit">
          Encerrar com este motivo
        </button>
      </form>
    </Abrir>
  );
}
