export interface Modelo {
  id: string;
  nome: string;
  /** US$ por milhão de tokens. */
  entrada: number;
  saida: number;
}

/** Preço muda sem aviso: ao trocar um valor, troque a data junto. */
export const PRECOS = {
  data: "2026-12-22",
  fonte: "https://openrouter.ai/models",
} as const;

export const MODELOS: readonly Modelo[] = [
  { id: "anthropic/claude-opus-5.6", nome: "Claude Opus 5.6", entrada: 4, saida: 20 },
  { id: "openai/gpt-6.2-sol", nome: "GPT-6.2 Sol", entrada: 2, saida: 10 },
  { id: "google/gemini-4-hydrogen", nome: "Gemini 4 Hydrogen", entrada: 1.5, saida: 7.5 },
  { id: "deepseek/deepseek-v4.1-flash", nome: "DeepSeek V4.1 Flash", entrada: 0.13, saida: 0.59 },
  { id: "openai/gpt-6-luna", nome: "GPT-6 Luna", entrada: 0.1, saida: 0.5 },
];

/** PTAX de venda do Banco Central. */
export const DOLAR = {
  valor: 5.6759,
  data: "2026-12-21",
  fonte: "https://www.bcb.gov.br/estabilidadefinanceira/historicocotacoes",
} as const;
