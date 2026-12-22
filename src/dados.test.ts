import { expect, test } from "bun:test";
import { PROJETOS } from "./dados";
import { PRECOS } from "./precos";
import { CRITERIOS, criterios, situacao } from "./regras";

test("cada projeto tem endereço próprio", () => {
  const ids = PROJETOS.map((p) => p.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/);
});

test("a demonstração mostra todas as situações", () => {
  const por = Object.groupBy(PROJETOS, situacao);
  const nomes = Object.fromEntries(Object.entries(por).map(([s, lista]) => [s, lista.map((p) => p.id)]));
  expect(nomes).toEqual({
    pronto: ["propostas", "manuais"],
    andamento: ["vendas", "traducao", "produtos"],
    travado: ["cobranca", "contratos", "atas"],
    estavel: ["duvidas", "chamados"],
    atencao: ["notas"],
    encerrado: ["curriculos"],
  });
});

test("quem está numa fase cumpriu os critérios marcados à mão das fases anteriores", () => {
  const ordem = ["ideia", "prova", "piloto"] as const;
  for (const p of PROJETOS) {
    const chegou = ordem.findIndex((f) => f === p.fase);
    const anteriores = p.fase === "producao" ? ordem : ordem.slice(0, Math.max(chegou, 0));
    for (const fase of anteriores) {
      const faltam = criterios({ ...p, fase }).filter((c) => !c.conta && !c.feito);
      expect({ projeto: p.id, fase, faltam: faltam.map((c) => c.id) }).toEqual({ projeto: p.id, fase, faltam: [] });
    }
  }
});

test("só há critério conhecido e marcável em feitos", () => {
  const marcaveis = Object.values(CRITERIOS).flatMap((lista) => lista.filter((c) => !c.conta).map((c) => c.id));
  for (const p of PROJETOS) for (const id of p.feitos) expect(marcaveis).toContain(id);
});

test("o histórico anda para a frente e não passa da data dos preços", () => {
  for (const p of PROJETOS) {
    const datas = p.historico.map((e) => e.data);
    expect(datas).toEqual(datas.toSorted());
    expect((datas.at(-1) ?? "") <= PRECOS.data).toBe(true);
  }
});
