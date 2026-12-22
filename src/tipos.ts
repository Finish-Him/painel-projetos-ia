export type Fase = "ideia" | "prova" | "piloto" | "producao" | "encerrado";

/** Escala de 1 (baixo) a 5 (alto). */
export type Grau = 1 | 2 | 3 | 4 | 5;

export interface Metrica {
  nome: string;
  unidade: string;
  /** Valor antes da IA. */
  antes: number;
  meta: number;
  /** Valor medido com a IA. Nulo enquanto ninguém mediu. */
  medido: number | null;
}

export interface Uso {
  modelo: string;
  usosPorMes: number;
  tokensEntrada: number;
  tokensSaida: number;
  /** Em reais. */
  tetoMensal: number;
}

export interface Evento {
  /** AAAA-MM-DD */
  data: string;
  texto: string;
}

export interface Projeto {
  id: string;
  nome: string;
  area: string;
  problema: string;
  valor: Grau;
  esforco: Grau;
  risco: Grau;
  dadoPessoal: boolean;
  fase: Fase;
  metrica: Metrica | null;
  uso: Uso;
  /** Critérios marcados à mão. Os que saem de conta nunca entram aqui. */
  feitos: readonly string[];
  historico: readonly Evento[];
  /** Motivo. Só existe em projeto encerrado. */
  encerramento?: string;
}
