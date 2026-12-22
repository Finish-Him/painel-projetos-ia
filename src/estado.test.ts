import { describe, expect, test } from "bun:test";
import { PROJETOS } from "./dados";
import { idLivre, mudar, type Acao } from "./estado";
import { criterios, motivos, situacao } from "./regras";
import type { Projeto } from "./tipos";

const HOJE = "2026-12-22";

const achar = (lista: readonly Projeto[], id: string): Projeto => {
  const p = lista.find((x) => x.id === id);
  if (!p) throw new Error(`Projeto não existe: ${id}`);
  return p;
};

const aplicar = (acoes: readonly Acao[], inicio = PROJETOS) =>
  acoes.reduce<readonly Projeto[]>((lista, acao) => mudar(lista, acao, HOJE), inicio);

describe("marcar critério", () => {
  test("liga e desliga", () => {
    const acao: Acao = { tipo: "marcar", id: "produtos", criterio: "erros" };
    expect(situacao(achar(aplicar([acao]), "produtos"))).toBe("pronto");
    expect(achar(aplicar([acao, acao]), "produtos").feitos).toEqual(achar(PROJETOS, "produtos").feitos);
  });

  test("critério que sai de conta, de outra fase ou inexistente não aceita marcação", () => {
    for (const criterio of ["meta-prova", "custo-prova", "semanas", "nada"]) {
      expect(aplicar([{ tipo: "marcar", id: "produtos", criterio }])).toEqual(PROJETOS);
    }
  });
});

describe("avançar de fase", () => {
  test("projeto travado ou incompleto não passa", () => {
    for (const p of PROJETOS.filter((x) => situacao(x) !== "pronto")) {
      expect(aplicar([{ tipo: "avancar", id: p.id }])).toEqual(PROJETOS);
    }
  });

  test("da prova para o piloto, a medida do teste não vale mais", () => {
    const p = achar(aplicar([{ tipo: "avancar", id: "manuais" }]), "manuais");
    expect(p.fase).toBe("piloto");
    expect(p.metrica?.medido).toBeNull();
    expect(p.historico.at(-1)).toEqual({ data: HOJE, texto: "Passou para piloto" });
  });

  test("do piloto para a produção, a medida continua", () => {
    const p = achar(
      aplicar([
        { tipo: "marcar", id: "contratos", criterio: "aviso" },
        { tipo: "avancar", id: "contratos" },
      ]),
      "contratos",
    );
    expect(p.fase).toBe("producao");
    expect(p.metrica?.medido).toBe(28);
    expect(situacao(p)).toBe("estavel");
  });
});

describe("trocar de modelo", () => {
  test("destrava o custo, mas exige medir de novo", () => {
    const trocar: Acao = { tipo: "usar", id: "atas", uso: { modelo: "google/gemini-4-hydrogen" } };
    expect(motivos(achar(PROJETOS, "atas"))).toHaveLength(1);

    const trocado = achar(aplicar([trocar]), "atas");
    expect(motivos(trocado)).toEqual([]);
    expect(trocado.metrica?.medido).toBeNull();
    expect(trocado.historico.at(-1)?.texto).toBe("Modelo trocado para Gemini 4 Hydrogen. Falta medir de novo");
    expect(situacao(trocado)).toBe("andamento");

    const medido = achar(aplicar([trocar, { tipo: "medir", id: "atas", medido: 2 }]), "atas");
    expect(situacao(medido)).toBe("pronto");
  });

  test("mudar volume ou teto não apaga a medida", () => {
    const p = achar(aplicar([{ tipo: "usar", id: "atas", uso: { tetoMensal: 900 } }]), "atas");
    expect(p.metrica?.medido).toBe(1);
    expect(situacao(p)).toBe("pronto");
  });

  test("em produção, trocar sem medir tira o projeto do combinado", () => {
    const p = achar(aplicar([{ tipo: "usar", id: "duvidas", uso: { modelo: "openai/gpt-6.2-sol" } }]), "duvidas");
    expect(situacao(p)).toBe("atencao");
  });

  test("modelo sem preço é recusado", () => {
    expect(aplicar([{ tipo: "usar", id: "atas", uso: { modelo: "inventado" } }])).toEqual(PROJETOS);
  });
});

describe("encerrar", () => {
  test("exige motivo", () => {
    expect(aplicar([{ tipo: "encerrar", id: "atas", motivo: "   " }])).toEqual(PROJETOS);
    const p = achar(aplicar([{ tipo: "encerrar", id: "atas", motivo: " Ninguém usa. " }]), "atas");
    expect(p.fase).toBe("encerrado");
    expect(p.encerramento).toBe("Ninguém usa.");
  });

  test("projeto encerrado não muda mais", () => {
    const acoes: Acao[] = [
      { tipo: "avancar", id: "curriculos" },
      { tipo: "medir", id: "curriculos", medido: 1 },
      { tipo: "encerrar", id: "curriculos", motivo: "Outro motivo" },
      { tipo: "pontuar", id: "curriculos", campo: "valor", grau: 1 },
    ];
    expect(aplicar(acoes)).toEqual(PROJETOS);
  });
});

describe("ideia nova", () => {
  const ideia = {
    nome: "Atas de Reunião",
    area: "RH",
    problema: "Ninguém anota.",
    valor: 3,
    esforco: 2,
    risco: 2,
    dadoPessoal: false,
  } as const;

  test("ganha endereço sem acento e sem repetir", () => {
    expect(idLivre("Atas de Reunião", PROJETOS)).toBe("atas-de-reuniao");
    expect(idLivre("Atas", PROJETOS)).toBe("atas-2");
    expect(idLivre("¿?!", PROJETOS)).toBe("ideia");
  });

  test("entra na fila sem nenhum critério cumprido e chega à prova depois de cumprir todos", () => {
    const id = idLivre(ideia.nome, PROJETOS);
    const criada = aplicar([{ tipo: "criar", id, ideia }]);
    expect(criterios(achar(criada, id)).every((c) => !c.feito)).toBe(true);

    const pronta = aplicar(
      [
        { tipo: "marcar", id, criterio: "problema" },
        { tipo: "marcar", id, criterio: "dono" },
        { tipo: "definir", id, metrica: { nome: "Atas no prazo", unidade: "%", antes: 20, meta: 90 } },
        { tipo: "avancar", id },
      ],
      criada,
    );
    expect(achar(pronta, id).fase).toBe("prova");
  });
});
