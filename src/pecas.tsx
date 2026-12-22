import { useEffect, useId, useState } from "react";
import type { Acao } from "./estado";
import { lerNumero, numero, reais } from "./formato";
import { MODELOS } from "./precos";
import { custoMensal, dentroDoTeto, explicacao, nota, PESO, situacao, type Situacao } from "./regras";
import { linkDoProjeto } from "./rota";
import type { Grau, Projeto } from "./tipos";

export type Agir = (acao: Acao) => void;

/** Grade de 24, traço de 2. A cor vem do texto ao redor. */
const TRACOS = {
  resumo: "M6 3h12v18H6zM9.5 8h5M9.5 12h5M9.5 16h3",
  fila: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
  fases:
    "M7.5 12h2M14.5 12h2M5 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM19 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z",
  custo:
    "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM14.8 9.4C14.3 8.5 13.2 8 12 8c-1.6 0-2.8.8-2.8 2s1.2 1.7 2.8 2 2.8.8 2.8 2-1.2 2-2.8 2c-1.2 0-2.3-.5-2.8-1.4M12 6.3V8M12 16v1.7",
  cancela: "M4 20h5M6.5 20V6M6.5 8.5H21v4.5H6.5",
  alerta: "M12 4 3 19.5h18L12 4ZM12 10v4M12 16.7h.01",
  seta: "M5 12h14M13 6l6 6-6 6",
  relogio: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2",
  certo: "M5 12.5 10 17.5 19.5 7",
  fim: "M6.5 6.5h11v11h-11z",
  voltar: "M19 12H5M11 6l-6 6 6 6",
  mais: "M12 5v14M5 12h14",
  copiar: "M9 9h11v11H9zM5 15H4V4h11v1",
} as const;

export type NomeIcone = keyof typeof TRACOS;

export function Icone({ nome }: { nome: NomeIcone }) {
  return (
    <svg className="icone" viewBox="0 0 24 24" aria-hidden="true">
      <path d={TRACOS[nome]} />
    </svg>
  );
}

/** Título da tela e da aba do navegador. */
export function Titulo({ texto }: { texto: string }) {
  useEffect(() => {
    document.title = `${texto} · Painel de projetos de IA`;
  }, [texto]);
  return <h1>{texto}</h1>;
}

export const SELOS: Record<Situacao, { texto: string; icone: NomeIcone }> = {
  travado: { texto: "Travado", icone: "cancela" },
  atencao: { texto: "Fora do combinado", icone: "alerta" },
  pronto: { texto: "Pronto", icone: "seta" },
  andamento: { texto: "Em andamento", icone: "relogio" },
  estavel: { texto: "Em ordem", icone: "certo" },
  encerrado: { texto: "Encerrado", icone: "fim" },
};

export function Selo({ projeto }: { projeto: Projeto }) {
  const estado = situacao(projeto);
  return (
    <span className="selo" data-situacao={estado}>
      <Icone nome={SELOS[estado].icone} />
      {SELOS[estado].texto}
    </span>
  );
}

/** A situação numa linha: o ícone diz qual é, o texto diz por quê. */
export function Estado({ projeto }: { projeto: Projeto }) {
  const estado = situacao(projeto);
  return (
    <span className="estado" data-situacao={estado}>
      <Icone nome={SELOS[estado].icone} />
      <span className="so-leitor">{SELOS[estado].texto}.</span>
      {explicacao(projeto)}
    </span>
  );
}

/** Abre em outra aba: dentro do Hugging Face a página é embutida, e sites como o GitHub não abrem no quadro. */
export function LinkExterno({ para, children }: { para: string; children: string }) {
  return (
    <a href={para} target="_blank" rel="noopener">
      {children}
    </a>
  );
}

export function CartaoProjeto({ projeto }: { projeto: Projeto }) {
  return (
    <a className="cartao" href={linkDoProjeto(projeto.id)}>
      <span className="nome">{projeto.nome}</span>
      <Estado projeto={projeto} />
    </a>
  );
}

/** Valor contra um limite. Se passa dele, um risco mostra onde o limite ficava. O número vai sempre no texto ao lado. */
export function Barra({ valor, limite }: { valor: number; limite: number }) {
  const passou = valor > limite;
  const escala = passou ? valor : limite;
  const parte = (n: number) => `${escala === 0 ? 0 : (n / escala) * 100}%`;
  return (
    <span className="barra" data-passou={passou} aria-hidden="true">
      <span style={{ inlineSize: parte(valor) }} />
      {passou && <i style={{ insetInlineStart: parte(limite) }} />}
    </span>
  );
}

const ERRO_NUMERO = "Escreva só o número, como 1.500 ou 1,5.";

export function CampoNumero({ rotulo, valor, aoMudar }: { rotulo: string; valor?: number; aoMudar: (valor: number | null) => void }) {
  const id = useId();
  const [texto, setTexto] = useState(valor === undefined ? "" : numero(valor));
  const errado = texto !== "" && lerNumero(texto) === null;
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        required
        value={texto}
        aria-invalid={errado}
        aria-describedby={errado ? `${id}-erro` : undefined}
        onChange={(evento) => {
          setTexto(evento.target.value);
          aoMudar(lerNumero(evento.target.value));
        }}
      />
      {errado && (
        <p className="erro" id={`${id}-erro`}>
          {ERRO_NUMERO}
        </p>
      )}
    </div>
  );
}

type Graus = Pick<Projeto, "valor" | "esforco" | "risco">;
export type CampoGrau = keyof Graus;

const GRAUS: readonly Grau[] = [1, 2, 3, 4, 5];
const CAMPOS: readonly { campo: CampoGrau; rotulo: string }[] = [
  { campo: "valor", rotulo: "Valor para a área" },
  { campo: "esforco", rotulo: "Esforço" },
  { campo: "risco", rotulo: "Risco" },
];

/** A nota e as três escolhas que a formam. */
export function Pontos({ graus, aoMudar }: { graus: Graus; aoMudar: (campo: CampoGrau, grau: Grau) => void }) {
  const grupo = useId();
  const pontos = nota(graus);
  return (
    <section className="quadro pontos">
      <h2>
        Nota <output>{numero(pontos.total)}</output>
      </h2>
      {CAMPOS.map(({ campo, rotulo }) => (
        <fieldset key={campo}>
          <legend>
            {rotulo}
            <span className="apoio">
              {numero(pontos[campo])} de {PESO[campo]} pontos
            </span>
          </legend>
          <Barra valor={pontos[campo]} limite={PESO[campo]} />
          <div className="graus">
            {GRAUS.map((grau) => (
              <label key={grau}>
                <input
                  type="radio"
                  name={`${grupo}-${campo}`}
                  checked={graus[campo] === grau}
                  onChange={() => aoMudar(campo, grau)}
                />
                {grau}
              </label>
            ))}
          </div>
          <p className="pontas" aria-hidden="true">
            <span>baixo</span>
            <span>alto</span>
          </p>
        </fieldset>
      ))}
    </section>
  );
}

/** Quanto este projeto custaria por mês em cada modelo. */
export function EscolherModelo({ projeto, agir }: { projeto: Projeto; agir: Agir }) {
  const grupo = useId();
  const { uso } = projeto;
  return (
    <div className="modelos">
      <fieldset>
        <legend>Custo por mês em cada modelo</legend>
        {MODELOS.map((modelo) => {
          const outro = { ...uso, modelo: modelo.id };
          return (
            <label key={modelo.id}>
              <input
                type="radio"
                name={grupo}
                checked={modelo.id === uso.modelo}
                onChange={() => agir({ tipo: "usar", id: projeto.id, uso: { modelo: modelo.id } })}
              />
              <span>{modelo.nome}</span>
              <span className="numero">
                {reais(custoMensal(outro))}
                {!dentroDoTeto(outro) && <span className="passou">acima do teto</span>}
              </span>
            </label>
          );
        })}
      </fieldset>
      <p className="apoio">Trocar de modelo apaga a medida: outro modelo, outro teste.</p>
      <div className="dupla">
        <CampoNumero
          rotulo="Usos por mês"
          valor={uso.usosPorMes}
          aoMudar={(usosPorMes) => usosPorMes !== null && agir({ tipo: "usar", id: projeto.id, uso: { usosPorMes } })}
        />
        <CampoNumero
          rotulo="Teto (R$)"
          valor={uso.tetoMensal}
          aoMudar={(tetoMensal) => tetoMensal !== null && agir({ tipo: "usar", id: projeto.id, uso: { tetoMensal } })}
        />
      </div>
      <p className="apoio">
        Cada uso: {numero(uso.tokensEntrada)} tokens de entrada e {numero(uso.tokensSaida)} de saída.
      </p>
    </div>
  );
}
