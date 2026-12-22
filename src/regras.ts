import { JUNTO, medida, reais } from "./formato";
import { DOLAR, MODELOS } from "./precos";
import type { Fase, Metrica, Projeto, Uso } from "./tipos";

export const TRILHO = ["ideia", "prova", "piloto", "producao"] as const;

export const NOME_FASE: Record<Fase, string> = {
  ideia: "Ideia",
  prova: "Prova de conceito",
  piloto: "Piloto",
  producao: "Produção",
  encerrado: "Encerrado",
};

const PROXIMA = { ideia: "prova", prova: "piloto", piloto: "producao" } as const;
export type Destino = (typeof PROXIMA)[keyof typeof PROXIMA];

export const proximaFase = (fase: Fase): Destino | null =>
  fase === "producao" || fase === "encerrado" ? null : PROXIMA[fase];

/** Para completar frase: "Ir para o piloto". */
export const COM_ARTIGO: Record<Destino, string> = {
  prova: "a prova de conceito",
  piloto: "o piloto",
  producao: "a produção",
};

// Prioridade

export interface Nota {
  valor: number;
  esforco: number;
  risco: number;
  total: number;
}

/** Quantos pontos cada parte pode dar. Somam 100. */
export const PESO = { valor: 60, esforco: 20, risco: 20 } as const;

/** De 0 a 100. Valor alto dá ponto; esforço e risco dão ponto quando são baixos. */
export function nota({ valor, esforco, risco }: Pick<Projeto, "valor" | "esforco" | "risco">): Nota {
  const partes = {
    valor: ((valor - 1) / 4) * PESO.valor,
    esforco: ((5 - esforco) / 4) * PESO.esforco,
    risco: ((5 - risco) / 4) * PESO.risco,
  };
  return { ...partes, total: partes.valor + partes.esforco + partes.risco };
}

// Custo, em reais

export function custoPorUso(uso: Uso): number {
  const modelo = MODELOS.find((m) => m.id === uso.modelo);
  if (!modelo) throw new Error(`Modelo sem preço: ${uso.modelo}`);
  const dolares = (uso.tokensEntrada * modelo.entrada + uso.tokensSaida * modelo.saida) / 1_000_000;
  return dolares * DOLAR.valor;
}

export const custoMensal = (uso: Uso) => custoPorUso(uso) * uso.usosPorMes;

export const dentroDoTeto = (uso: Uso) => custoMensal(uso) <= uso.tetoMensal;

// Métrica

/** Nulo enquanto ninguém mediu. A direção vem da meta: acima do valor de antes, quanto maior, melhor. */
export function bateuMeta(metrica: Metrica | null): boolean | null {
  if (!metrica || metrica.medido === null) return null;
  return metrica.meta >= metrica.antes ? metrica.medido >= metrica.meta : metrica.medido <= metrica.meta;
}

// Critérios para passar de fase

export interface Criterio {
  id: string;
  texto: string;
  /** Artigo de referência. O critério só vale para projeto que usa dado pessoal. */
  lei?: string;
  /** Sai de conta, não de marcação. */
  conta?: "definida" | "meta" | "custo";
}

export interface CriterioAvaliado extends Criterio {
  feito: boolean;
  detalhe?: string;
  /** Verdadeiro quando a evidência é contrária ou falta um cuidado com dado pessoal. */
  trava: boolean;
}

export const CRITERIOS: Record<"ideia" | "prova" | "piloto", readonly Criterio[]> = {
  ideia: [
    { id: "problema", texto: "Problema escrito com a área que vai usar" },
    { id: "metrica", texto: "Métrica com o valor de hoje e a meta", conta: "definida" },
    { id: "dono", texto: "Alguém da área responde pelo resultado" },
    { id: "base-legal", texto: "Base legal para usar o dado pessoal", lei: `LGPD, art.${JUNTO}7º` },
  ],
  prova: [
    { id: "meta-prova", texto: "Meta batida no teste", conta: "meta" },
    { id: "custo-prova", texto: "Custo dentro do teto", conta: "custo" },
    { id: "erros", texto: "Erros graves lidos por uma pessoa" },
    { id: "impacto", texto: "Impacto na proteção de dados avaliado", lei: `LGPD, art.${JUNTO}38` },
  ],
  piloto: [
    { id: "meta-piloto", texto: "Meta mantida no uso real", conta: "meta" },
    { id: "custo-piloto", texto: "Custo dentro do teto", conta: "custo" },
    { id: "semanas", texto: "Quatro semanas de uso real" },
    { id: "volta", texto: "Volta ao jeito antigo testada" },
    { id: "revisao", texto: "Uma pessoa revisa quando a IA erra" },
    { id: "aviso", texto: "Dono do dado avisado, com canal para pedir revisão", lei: `LGPD, arts.${JUNTO}9º e${JUNTO}20` },
  ],
};

export function criterios(projeto: Projeto): CriterioAvaliado[] {
  if (projeto.fase === "producao" || projeto.fase === "encerrado") return [];
  return CRITERIOS[projeto.fase].filter((c) => !c.lei || projeto.dadoPessoal).map((c) => avaliar(c, projeto));
}

function avaliar(criterio: Criterio, { metrica, uso, feitos }: Projeto): CriterioAvaliado {
  if (criterio.conta === "definida") {
    const detalhe = metrica
      ? `${metrica.nome}: ${medida(metrica.antes, metrica.unidade)} hoje, meta de ${medida(metrica.meta, metrica.unidade)}`
      : "Sem métrica ainda";
    return { ...criterio, feito: metrica !== null, detalhe, trava: false };
  }
  if (criterio.conta === "meta") {
    const bateu = bateuMeta(metrica);
    return { ...criterio, feito: bateu === true, detalhe: detalheDaMeta(metrica), trava: bateu === false };
  }
  if (criterio.conta === "custo") {
    const dentro = dentroDoTeto(uso);
    return { ...criterio, feito: dentro, detalhe: detalheDoCusto(uso), trava: !dentro };
  }
  const feito = feitos.includes(criterio.id);
  return { ...criterio, feito, trava: !feito && criterio.lei !== undefined };
}

export const faltando = (projeto: Projeto) => criterios(projeto).filter((c) => !c.feito);

export function detalheDaMeta(metrica: Metrica | null): string {
  if (!metrica) return "Sem métrica ainda";
  const meta = `meta de ${medida(metrica.meta, metrica.unidade)}`;
  if (metrica.medido === null) return `Ninguém mediu ainda, ${meta}`;
  return `${medida(metrica.medido, metrica.unidade)} medido, ${meta}`;
}

export const detalheDoCusto = (uso: Uso) => `${reais(custoMensal(uso))} por mês, teto de ${reais(uso.tetoMensal)}`;

// Situação

export type Situacao = "travado" | "pronto" | "andamento" | "atencao" | "estavel" | "encerrado";

export function situacao(projeto: Projeto): Situacao {
  if (projeto.fase === "encerrado") return "encerrado";
  if (projeto.fase === "producao") {
    return bateuMeta(projeto.metrica) === true && dentroDoTeto(projeto.uso) ? "estavel" : "atencao";
  }
  const faltam = faltando(projeto);
  if (faltam.length === 0) return "pronto";
  return faltam.some((c) => c.trava) ? "travado" : "andamento";
}

/** O que impede o projeto de andar, pronto para ler. Em produção, o que saiu do combinado. */
export function motivos(projeto: Projeto): string[] {
  if (projeto.fase === "producao") {
    const lista: string[] = [];
    const bateu = bateuMeta(projeto.metrica);
    if (bateu === null) lista.push(detalheDaMeta(projeto.metrica));
    if (bateu === false) lista.push(`Fora da meta: ${detalheDaMeta(projeto.metrica)}`);
    if (!dentroDoTeto(projeto.uso)) lista.push(`Custo acima do teto: ${detalheDoCusto(projeto.uso)}`);
    return lista;
  }
  return criterios(projeto)
    .filter((c) => c.trava)
    .map((c) => {
      if (c.conta === "meta") return `Fora da meta: ${c.detalhe}`;
      if (c.conta === "custo") return `Custo acima do teto: ${c.detalhe}`;
      return `Falta: ${c.texto.charAt(0).toLowerCase()}${c.texto.slice(1)} (${c.lei})`;
    });
}

export function ganho({ metrica }: Projeto): string {
  if (!metrica || metrica.medido === null) return "Sem medida";
  return `${metrica.nome}: de ${medida(metrica.antes, metrica.unidade)} para ${medida(metrica.medido, metrica.unidade)}`;
}

/** Uma linha que diz por que o projeto está assim. */
export function explicacao(projeto: Projeto): string {
  const estado = situacao(projeto);
  const destino = proximaFase(projeto.fase);
  if (estado === "travado" || estado === "atencao") return motivos(projeto).join(". ");
  if (estado === "pronto" && destino) return `Pode ir para ${COM_ARTIGO[destino]}`;
  if (estado === "andamento" && destino) {
    const n = faltando(projeto).length;
    return `${n === 1 ? "Falta 1 critério" : `Faltam ${n} critérios`} para ${COM_ARTIGO[destino]}`;
  }
  return projeto.encerramento ?? ganho(projeto);
}

// Resumo

export interface Resumo {
  por: Record<Situacao, Projeto[]>;
  /** Soma dos projetos em prova, piloto e produção. */
  gasto: number;
  teto: number;
}

export const gastando = (projeto: Projeto) => projeto.fase !== "ideia" && projeto.fase !== "encerrado";

export function resumir(projetos: readonly Projeto[]): Resumo {
  const por: Resumo["por"] = { travado: [], pronto: [], andamento: [], atencao: [], estavel: [], encerrado: [] };
  for (const projeto of projetos) por[situacao(projeto)].push(projeto);
  const ativos = projetos.filter(gastando);
  return {
    por,
    gasto: ativos.reduce((soma, p) => soma + custoMensal(p.uso), 0),
    teto: ativos.reduce((soma, p) => soma + p.uso.tetoMensal, 0),
  };
}

/** A ordem em que a diretoria lê: primeiro o que espera decisão. */
export const SECOES: readonly (readonly [Situacao, string])[] = [
  ["travado", "Travados"],
  ["atencao", "Fora do combinado"],
  ["pronto", "Prontos para avançar"],
  ["estavel", "Em produção"],
  ["andamento", "Em andamento"],
  ["encerrado", "Encerrados"],
];

const contar = (n: number, um: string, varios: string) => (n === 0 ? [] : [`${n} ${n === 1 ? um : varios}`]);

/** A frase que abre o resumo. */
export function destaque({ por }: Resumo): string {
  const partes = [
    ...contar(por.travado.length, "projeto travado", "projetos travados"),
    ...contar(por.atencao.length, "fora do combinado", "fora do combinado"),
    ...contar(por.pronto.length, "pronto para avançar", "prontos para avançar"),
  ];
  return partes.length === 0 ? "Nenhum projeto espera decisão." : `${new Intl.ListFormat("pt-BR").format(partes)}.`;
}

const comPonto = (texto: string) => `${texto.replace(/[.\s]+$/, "")}.`;

/** Texto simples, para colar num e-mail. Cada projeto aparece uma vez. */
export function textoDoResumo(projetos: readonly Projeto[], data: string): string {
  const { por, gasto, teto } = resumir(projetos);
  const linhas = [`Projetos de IA em ${data}`];
  for (const [chave, titulo] of SECOES) {
    const lista = por[chave];
    if (lista.length === 0) continue;
    linhas.push("", `${titulo}: ${lista.length}`, ...lista.map((p) => `- ${p.nome}. ${comPonto(explicacao(p))}`));
  }
  linhas.push("", `Gasto com modelos: ${reais(gasto)} por mês, teto de ${reais(teto)}`);
  return linhas.join("\n");
}
