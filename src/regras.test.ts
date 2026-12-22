import { describe, expect, test } from "bun:test";
import { PROJETOS } from "./dados";
import { DOLAR, MODELOS } from "./precos";
import {
  bateuMeta,
  criterios,
  custoMensal,
  custoPorUso,
  dentroDoTeto,
  gastando,
  motivos,
  nota,
  proximaFase,
  resumir,
  situacao,
  textoDoResumo,
} from "./regras";
import type { Grau, Metrica, Projeto, Uso } from "./tipos";

/** Troca o espaço que não quebra linha por espaço comum, para comparar texto. */
const plano = (texto: string) => texto.replace(/\s/g, " ");

const GRAUS: readonly Grau[] = [1, 2, 3, 4, 5];

const uso = (mudancas: Partial<Uso> = {}): Uso => ({
  modelo: "openai/gpt-6.2-sol",
  usosPorMes: 100,
  tokensEntrada: 1_000,
  tokensSaida: 100,
  tetoMensal: 50,
  ...mudancas,
});

const metrica = (mudancas: Partial<Metrica> = {}): Metrica => ({
  nome: "Tempo de resposta",
  unidade: "min",
  antes: 60,
  meta: 10,
  medido: 8,
  ...mudancas,
});

const projeto = (mudancas: Partial<Projeto> = {}): Projeto => ({
  id: "teste",
  nome: "Teste",
  area: "TI",
  problema: "Demora.",
  valor: 3,
  esforco: 3,
  risco: 3,
  dadoPessoal: false,
  fase: "prova",
  metrica: metrica(),
  uso: uso(),
  feitos: ["erros"],
  historico: [],
  ...mudancas,
});

describe("nota", () => {
  test("vai de 0 a 100, e as partes somam o total em toda combinação", () => {
    expect(nota({ valor: 5, esforco: 1, risco: 1 }).total).toBe(100);
    expect(nota({ valor: 1, esforco: 5, risco: 5 }).total).toBe(0);
    for (const valor of GRAUS)
      for (const esforco of GRAUS)
        for (const risco of GRAUS) {
          const n = nota({ valor, esforco, risco });
          expect(n.total).toBe(n.valor + n.esforco + n.risco);
          expect(n.total).toBeWithin(0, 101);
        }
  });

  test("mais valor sobe a nota; mais esforço ou mais risco desce", () => {
    const base = nota({ valor: 3, esforco: 3, risco: 3 }).total;
    expect(nota({ valor: 4, esforco: 3, risco: 3 }).total).toBeGreaterThan(base);
    expect(nota({ valor: 3, esforco: 4, risco: 3 }).total).toBeLessThan(base);
    expect(nota({ valor: 3, esforco: 3, risco: 4 }).total).toBeLessThan(base);
  });
});

describe("custo", () => {
  test("um milhão de tokens de entrada e um de saída custam a soma da tabela, em reais", () => {
    for (const modelo of MODELOS) {
      const custo = custoPorUso(uso({ modelo: modelo.id, tokensEntrada: 1_000_000, tokensSaida: 1_000_000 }));
      expect(custo).toBeCloseTo((modelo.entrada + modelo.saida) * DOLAR.valor, 6);
    }
  });

  test("por mês, multiplica pelo número de usos", () => {
    expect(custoMensal(uso({ usosPorMes: 300 }))).toBeCloseTo(custoPorUso(uso()) * 300, 9);
  });

  test("custo igual ao teto ainda está dentro", () => {
    const caro = uso();
    expect(dentroDoTeto({ ...caro, tetoMensal: custoMensal(caro) })).toBe(true);
    expect(dentroDoTeto({ ...caro, tetoMensal: custoMensal(caro) - 0.01 })).toBe(false);
  });

  test("modelo sem preço dá erro em vez de custo zero", () => {
    expect(() => custoPorUso(uso({ modelo: "inventado" }))).toThrow("Modelo sem preço");
  });
});

describe("meta", () => {
  test("se a meta é menor que o valor de antes, quanto menor, melhor", () => {
    expect(bateuMeta(metrica({ antes: 60, meta: 10, medido: 10 }))).toBe(true);
    expect(bateuMeta(metrica({ antes: 60, meta: 10, medido: 11 }))).toBe(false);
  });

  test("se a meta é maior que o valor de antes, quanto maior, melhor", () => {
    expect(bateuMeta(metrica({ antes: 40, meta: 80, medido: 80 }))).toBe(true);
    expect(bateuMeta(metrica({ antes: 40, meta: 80, medido: 79 }))).toBe(false);
  });

  test("sem medida, não diz que bateu nem que falhou", () => {
    expect(bateuMeta(metrica({ medido: null }))).toBeNull();
    expect(bateuMeta(null)).toBeNull();
  });
});

describe("critérios", () => {
  test("dado pessoal acrescenta o critério da LGPD em cada fase", () => {
    for (const fase of ["ideia", "prova", "piloto"] as const) {
      const sem = criterios(projeto({ fase }));
      const com = criterios(projeto({ fase, dadoPessoal: true }));
      expect(sem.some((c) => c.lei)).toBe(false);
      expect(com.length).toBe(sem.length + 1);
      expect(com.at(-1)?.lei).toStartWith("LGPD");
    }
  });

  test("produção e encerrado não têm critério de passagem", () => {
    expect(criterios(projeto({ fase: "producao" }))).toEqual([]);
    expect(criterios(projeto({ fase: "encerrado" }))).toEqual([]);
    expect(proximaFase("producao")).toBeNull();
    expect(proximaFase("encerrado")).toBeNull();
  });
});

describe("situação", () => {
  test("pronto só com todos os critérios cumpridos", () => {
    expect(situacao(projeto())).toBe("pronto");
    expect(situacao(projeto({ feitos: [] }))).toBe("andamento");
  });

  test("falta de medida é andamento; medida ruim trava", () => {
    expect(situacao(projeto({ metrica: metrica({ medido: null }) }))).toBe("andamento");
    expect(situacao(projeto({ metrica: metrica({ medido: 30 }) }))).toBe("travado");
  });

  test("custo acima do teto trava, mesmo com o resto pronto", () => {
    const caro = projeto({ uso: uso({ tetoMensal: 0 }) });
    expect(situacao(caro)).toBe("travado");
    expect(plano(motivos(caro)[0] ?? "")).toBe("Custo acima do teto: R$ 1,70 por mês, teto de R$ 0");
  });

  test("dado pessoal sem o cuidado da fase trava e cita a lei", () => {
    const p = projeto({ dadoPessoal: true });
    expect(situacao(p)).toBe("travado");
    expect(motivos(p).map(plano)).toEqual(["Falta: impacto na proteção de dados avaliado (LGPD, art. 38)"]);
  });

  test("em produção, só está em ordem com meta batida e custo no teto", () => {
    expect(situacao(projeto({ fase: "producao" }))).toBe("estavel");
    expect(situacao(projeto({ fase: "producao", metrica: metrica({ medido: 11 }) }))).toBe("atencao");
    expect(situacao(projeto({ fase: "producao", metrica: metrica({ medido: null }) }))).toBe("atencao");
    expect(situacao(projeto({ fase: "producao", uso: uso({ tetoMensal: 0 }) }))).toBe("atencao");
  });

  test("todo projeto travado ou fora do combinado diz por quê, e os outros não dizem nada", () => {
    for (const p of PROJETOS) {
      const explica = ["travado", "atencao"].includes(situacao(p));
      expect(motivos(p).length > 0).toBe(explica);
    }
  });
});

describe("resumo", () => {
  test("o gasto soma só prova, piloto e produção", () => {
    const { gasto, teto } = resumir(PROJETOS);
    const ativos = PROJETOS.filter((p) => ["prova", "piloto", "producao"].includes(p.fase));
    expect(PROJETOS.filter(gastando)).toEqual(ativos);
    expect(gasto).toBeCloseTo(ativos.reduce((soma, p) => soma + custoMensal(p.uso), 0), 9);
    expect(teto).toBe(ativos.reduce((soma, p) => soma + p.uso.tetoMensal, 0));
  });

  test("cada projeto aparece uma vez no texto", () => {
    const texto = textoDoResumo(PROJETOS, "22/12/2026");
    expect(texto).toContain("Triagem de currículos. No teste, trocar só o nome do candidato");
    for (const p of PROJETOS) expect(texto.split(`- ${p.nome}. `).length).toBe(2);
    expect(texto).not.toMatch(/undefined|null|NaN|\.\./);
  });

  test("seção vazia não aparece", () => {
    const texto = plano(textoDoResumo([projeto()], "22/12/2026"));
    expect(texto).toContain("Prontos para avançar: 1 - Teste. Pode ir para o piloto.");
    expect(texto).not.toContain("Travados");
    expect(texto).not.toContain("Encerrados");
  });
});
