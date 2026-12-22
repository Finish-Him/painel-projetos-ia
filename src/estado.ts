import { medida } from "./formato";
import { MODELOS } from "./precos";
import { criterios, NOME_FASE, proximaFase, situacao } from "./regras";
import type { Grau, Metrica, Projeto, Uso } from "./tipos";

export type NovaIdeia = Pick<Projeto, "nome" | "area" | "problema" | "valor" | "esforco" | "risco" | "dadoPessoal">;

export type Acao =
  | { tipo: "criar"; id: string; ideia: NovaIdeia }
  | { tipo: "pontuar"; id: string; campo: "valor" | "esforco" | "risco"; grau: Grau }
  | { tipo: "marcar"; id: string; criterio: string }
  | { tipo: "definir"; id: string; metrica: Omit<Metrica, "medido"> }
  | { tipo: "medir"; id: string; medido: number }
  | { tipo: "usar"; id: string; uso: Partial<Pick<Uso, "modelo" | "usosPorMes" | "tetoMensal">> }
  | { tipo: "avancar"; id: string }
  | { tipo: "encerrar"; id: string; motivo: string };

const USO_INICIAL: Uso = {
  modelo: "openai/gpt-6-luna",
  usosPorMes: 1_000,
  tokensEntrada: 2_000,
  tokensSaida: 400,
  tetoMensal: 100,
};

/** Endereço do projeto na página, sem repetir os que já existem. */
export function idLivre(nome: string, projetos: readonly Projeto[]): string {
  const base =
    nome
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "ideia";
  let id = base;
  for (let n = 2; projetos.some((p) => p.id === id); n++) id = `${base}-${n}`;
  return id;
}

/** Aplica a ação e devolve a lista nova. Ação que quebra uma regra não muda nada. */
export function mudar(projetos: readonly Projeto[], acao: Acao, data: string): readonly Projeto[] {
  if (acao.tipo === "criar") {
    const nova: Projeto = {
      ...acao.ideia,
      id: acao.id,
      fase: "ideia",
      metrica: null,
      uso: USO_INICIAL,
      feitos: [],
      historico: [{ data, texto: "Ideia registrada" }],
    };
    return [...projetos, nova];
  }
  return projetos.map((p) => (p.id === acao.id && p.fase !== "encerrado" ? mudarUm(p, acao, data) : p));
}

function mudarUm(projeto: Projeto, acao: Exclude<Acao, { tipo: "criar" }>, data: string): Projeto {
  const { metrica } = projeto;
  const anotar = (texto: string) => [...projeto.historico, { data, texto }];

  switch (acao.tipo) {
    case "pontuar":
      return { ...projeto, [acao.campo]: acao.grau };

    case "marcar": {
      const criterio = criterios(projeto).find((c) => c.id === acao.criterio);
      if (!criterio || criterio.conta) return projeto;
      const outros = projeto.feitos.filter((c) => c !== criterio.id);
      return { ...projeto, feitos: criterio.feito ? outros : [...outros, criterio.id] };
    }

    case "definir":
      return {
        ...projeto,
        metrica: { ...acao.metrica, medido: null },
        historico: anotar(`Métrica definida: ${acao.metrica.nome}`),
      };

    case "medir":
      if (!metrica) return projeto;
      return {
        ...projeto,
        metrica: { ...metrica, medido: acao.medido },
        historico: anotar(`Medido: ${medida(acao.medido, metrica.unidade)}`),
      };

    case "usar": {
      const uso = { ...projeto.uso, ...acao.uso };
      const modelo = MODELOS.find((m) => m.id === uso.modelo);
      if (!modelo) return projeto;
      if (uso.modelo === projeto.uso.modelo) return { ...projeto, uso };
      // Outro modelo erra de outro jeito: a medida antiga não prova nada sobre ele.
      const perdeu = metrica !== null && metrica.medido !== null;
      return {
        ...projeto,
        uso,
        metrica: perdeu ? { ...metrica, medido: null } : metrica,
        historico: anotar(`Modelo trocado para ${modelo.nome}${perdeu ? ". Falta medir de novo" : ""}`),
      };
    }

    case "avancar": {
      const destino = proximaFase(projeto.fase);
      if (!destino || situacao(projeto) !== "pronto") return projeto;
      // Teste não prova uso real: o piloto começa sem medida.
      const recomeca = destino === "piloto" && metrica !== null;
      return {
        ...projeto,
        fase: destino,
        metrica: recomeca ? { ...metrica, medido: null } : metrica,
        historico: anotar(`Passou para ${NOME_FASE[destino].toLowerCase()}`),
      };
    }

    case "encerrar": {
      const encerramento = acao.motivo.trim();
      if (encerramento === "") return projeto;
      return { ...projeto, fase: "encerrado", encerramento, historico: anotar("Encerrado") };
    }
  }
}
