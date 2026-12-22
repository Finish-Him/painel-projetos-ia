import { expect, test } from "bun:test";
import { cotacao, dia, hoje, lerNumero, medida, preco, reais } from "./formato";

/** Troca o espaço que não quebra linha por espaço comum, para comparar texto. */
const plano = (texto: string) => texto.replace(/\s/g, " ");

test("reais: sem centavos a partir de 100, com centavos abaixo, e o suficiente abaixo de 1", () => {
  expect(plano(reais(1176.4))).toBe("R$ 1.176");
  expect(plano(reais(42.4))).toBe("R$ 42,40");
  expect(plano(reais(0.0023555))).toBe("R$ 0,0024");
  expect(plano(reais(60))).toBe("R$ 60");
  expect(plano(reais(0))).toBe("R$ 0");
});

test("preço de tabela tem duas casas; cotação, até quatro", () => {
  expect(preco(4)).toBe("4,00");
  expect(preco(0.59)).toBe("0,59");
  expect(plano(cotacao(5.6759))).toBe("R$ 5,6759");
});

test("medida junta número e unidade", () => {
  expect(medida(22, "%")).toBe("22%");
  expect(plano(medida(1.5, "min"))).toBe("1,5 min");
});

test("datas no formato brasileiro e no fuso local", () => {
  expect(dia("2026-12-22")).toBe("22/12/2026");
  expect(hoje(new Date(2027, 0, 5, 23, 59))).toBe("2027-01-05");
});

test("lê número como se digita no Brasil", () => {
  expect(lerNumero("1.500")).toBe(1500);
  expect(lerNumero("1.234,5")).toBe(1234.5);
  expect(lerNumero("1,5")).toBe(1.5);
  expect(lerNumero("1.5")).toBe(1.5);
  expect(lerNumero("0")).toBe(0);
});

test("recusa o que não é número", () => {
  for (const texto of ["", "  ", "abc", "-3", "1,2,3", "10 min"]) expect(lerNumero(texto)).toBeNull();
});
