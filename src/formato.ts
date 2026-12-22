const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const real = (opcoes: Intl.NumberFormatOptions) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", ...opcoes });
const duasCasas = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const redondo = real({ minimumFractionDigits: 0, maximumFractionDigits: 0 });
const centavos = real({ minimumFractionDigits: 2, maximumFractionDigits: 2 });
const miudo = real({ maximumSignificantDigits: 2 });

/** Espaço que não deixa a linha quebrar entre o número e a unidade. */
export const JUNTO = String.fromCharCode(160);

export const numero = (valor: number) => decimal.format(valor);

export function reais(valor: number): string {
  if (valor >= 100 || Number.isInteger(valor)) return redondo.format(valor);
  return (valor >= 1 ? centavos : miudo).format(valor);
}

/** Preço de tabela: sempre com duas casas, para alinhar na coluna. */
export const preco = (valor: number) => duasCasas.format(valor);

/** Cotação: até quatro casas. */
export const cotacao = (valor: number) => real({ maximumFractionDigits: 4 }).format(valor);

export const medida = (valor: number, unidade: string) =>
  unidade === "%" ? `${numero(valor)}%` : `${numero(valor)}${JUNTO}${unidade}`;

export const dia = (iso: string) => iso.split("-").reverse().join("/");

/** Data de hoje no fuso de quem usa, como AAAA-MM-DD. */
export function hoje(agora = new Date()): string {
  const doisDigitos = (n: number) => String(n).padStart(2, "0");
  return `${agora.getFullYear()}-${doisDigitos(agora.getMonth() + 1)}-${doisDigitos(agora.getDate())}`;
}

/** Lê número digitado em português: "1.500", "1.234,5", "1,5" e também "1.5". Nulo se não for número positivo. */
export function lerNumero(texto: string): number | null {
  const limpo = texto.trim();
  if (limpo === "") return null;
  const milhar = /^[0-9]{1,3}([.][0-9]{3})+$/.test(limpo);
  const normal = limpo.includes(",") || milhar ? limpo.replaceAll(".", "").replace(",", ".") : limpo;
  const valor = Number(normal);
  return Number.isFinite(valor) && valor >= 0 ? valor : null;
}
