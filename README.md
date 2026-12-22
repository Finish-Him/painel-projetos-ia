# Painel de projetos de IA

Mostra qual ideia vem primeiro, o que falta para cada projeto ir à produção e se o custo do modelo cabe no teto.

**[Abrir a demonstração](https://finish-him-painel-projetos-ia.static.hf.space)**, sem login. A empresa, os projetos e os números são inventados. Os preços dos modelos são reais.

![Quatro telas do painel no celular: resumo, projeto travado, projeto liberado e custo](docs/telas.png)

## Teste em um minuto

1. Abra [Atas de reunião](https://finish-him-painel-projetos-ia.static.hf.space/#/projeto/atas). O piloto bateu a meta, mas custa R$ 736 por mês e o teto é R$ 400. A cancela fica fechada.
2. Em **Comparar modelos**, escolha um mais barato. O custo passa a caber no teto, e a medida some: outro modelo, outro teste.
3. Registre a medida nova. Se ela bater a meta, a cancela abre e o projeto pode ir para a produção.

## As regras

| Decisão | Como o painel decide |
|---|---|
| Qual ideia vem primeiro | Nota de 0 a 100. Valor para a área vale até 60 pontos; esforço baixo e risco baixo, até 20 cada. |
| Quando mudar de fase | Só com todos os critérios cumpridos. Meta e custo saem de conta: ninguém marca à mão. |
| Projeto com dado pessoal | Cada fase ganha um critério a mais, com o artigo da LGPD que serve de referência. |
| Da prova de conceito para o piloto | A medida recomeça. Teste não prova uso real. |
| Troca de modelo | A medida anterior deixa de valer. |
| Encerrar um projeto | Exige motivo, e ele aparece no resumo para a diretoria. |

Tudo isso está em [`src/regras.ts`](src/regras.ts) e [`src/estado.ts`](src/estado.ts), com teste para cada linha da tabela.

## Rodar no seu computador

Precisa do [Bun](https://bun.sh) 1.4 ou mais novo.

```bash
bun install
bun dev          # http://localhost:3000
bun test
bun run build    # gera dist/index.html, um arquivo só
```

Feito em TypeScript e React. Não há servidor, banco nem login: recarregar a página volta ao começo.

## De onde vêm os preços

- Modelos: [lista pública da OpenRouter](https://openrouter.ai/models), em 22/12/2026.
- Dólar: [PTAX de venda do Banco Central](https://www.bcb.gov.br/estabilidadefinanceira/historicocotacoes), de 21/12/2026.

Os dois ficam em [`src/precos.ts`](src/precos.ts), com a data.

## Autor

[Moisés Costa](https://www.linkedin.com/in/moises-costa-rj/). Licença [MIT](LICENSE).
