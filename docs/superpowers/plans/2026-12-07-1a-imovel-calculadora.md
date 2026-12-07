# FlipOS — 1a Ficha do imóvel + Calculadora unificada Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O imóvel ganha uma ficha editável com vários cenários de negócio calculados pela Calculadora unificada (motor do v9 + metas/veredito e comparador do Flip + modos morar), e a Calculadora avulsa vira imóvel com um clique.

**Architecture:** O motor (`src/engine/quick.ts`) já calcula tudo; esta etapa acrescenta `src/engine/verdict.ts` (metas → veredito, curva resultado × prazo). Cenários ficam em `properties/{id}/scenarios/{sid}` no Firestore (e no backend em memória), sempre gravados pelo servidor. A tela da calculadora é um componente cliente que recalcula a cada tecla com o mesmo motor; salvar chama server actions.

**Tech Stack:** o mesmo da fase 0 (Next 16, React 19, Firebase Admin, Vitest, Playwright).

**Spec:** `docs/specs/plano-comercial.md` (seções "Produto e módulos", "Como fundir os códigos": Calculadora = motor v9 + cenários e metas do Flip + modo morar do DeepSeek). Metas e veredito copiados do app Flip (`metaMiss`/`verdict`).

## Global Constraints

- Tudo da fase 0 continua valendo (pt-BR, paleta sem vermelho, escritas só no servidor, motor é a única fonte de números).
- Veredito: resultado (lucro líquido − custo de oportunidade) ≤ 0 → "Perde do banco"; senão, zero metas não batidas → "Bate as metas"; uma → "Falta 1 meta"; N → "Falta N metas". Meta com valor 0 está desligada.
- Metas padrão da conta: resultado mínimo R$ 50.000; retorno líquido mínimo 20%; vantagem sobre o banco 10 pontos; prazo máximo 18 meses; reforma máxima por m² desligada (0).
- Cenários por imóvel: no máximo 8; comparador mostra até 4; o primeiro cenário nasce com o nome "Base".
- Só modo `flip` tem veredito; os modos morar mostram desconto/valorização.

## Review Focus

1. Campo numérico apagado no meio da digitação: o cálculo trata como vazio (valor automático) e nunca mostra NaN. → Task 4 (`QuickCalculator` usa `parseBRL`; teste E2E apaga o preço).
2. Usuário de outra conta abre `/imoveis/<id>` de quem não é dele: 404, sem vazar nome. → Task 3 (contrato `getProperty` devolve null) e Task 5 (página chama `notFound()`).
3. Salvar a calculadora avulsa como imóvel no plano grátis já com 1 ativo: mostra a mensagem do limite e não perde o que foi digitado (rascunho fica no localStorage). → Task 6.
4. Excluir o último cenário: recusado (sempre fica 1). → Task 3.
5. Sócio/contador (só leitura) tentando salvar cenário ou metas: recusado com a mensagem de permissão. → Task 3.

---

### Task 1: Metas e veredito

**Files:** Create `src/engine/verdict.ts`; Test `tests/engine/verdict.test.ts`

**Interfaces — Produces:**
- `type Goals = { resultadoMin: number; retornoMin: number; spreadMin: number; prazoMax: number; reformaM2Max: number }`; `GOALS_DEFAULT`.
- `goalsFrom(orgParams: Record<string, unknown>): Goals` (lê `goal_resultadoMin` etc., cai no padrão).
- `goalMisses(r: QuickResult, g: Goals): string[]` (textos do Flip: "resultado abaixo de R$ 50.000", "retorno abaixo de 20%", "vantagem sobre o banco menor que 10%", "prazo passa de 18 meses", "reforma passa de R$ X/m²").
- `verdict(r: QuickResult, g: Goals): { label: string; tone: "pos" | "warn" | "neg" | "neutral"; misses: string[] }` (modos morar → `neutral` "Para morar").
- `resultByMonths(ctx, i: QuickInput, months: number[]): { m: number; res: number; breakEven: number | null }[]` (varia `vendaM` para o prazo total bater `m`; meses menores que desocupação+obra são omitidos).

- [ ] Testes: resultado ≤ 0 → "Perde do banco"/neg; todas batidas → "Bate as metas"/pos; uma faltando → "Falta 1 meta" com o texto; prazo 24 com máximo 18 → miss "prazo passa de 18 meses"; meta 0 desligada; `goalsFrom({goal_prazoMax: 12})` muda só o prazo; `resultByMonths` para [6,12,24] devolve `res` decrescente (mais carregamento e oportunidade).
- [ ] FAIL → implementar → PASS → commit `feat(engine): metas e veredito`.

### Task 2: Contexto da conta (parâmetros) e metas na conta

**Files:** Modify `src/lib/backend/types.ts`, `memory.ts`, `firestore.ts`; Test `tests/lib/backend-contract.test.ts`

**Interfaces — Produces:** `Org` ganha `params: Record<string, number | string>`; `Backend.updateOrgParams(orgId: string, patch: Record<string, number | string | null>): Promise<void>` (só dono/admin; `null` apaga a chave; chaves aceitas = `P0` do motor + `goal_*`).

- [ ] Testes de contrato: dono grava `{meta: 25, goal_prazoMax: 12}` e `myOrgs()` devolve os dois; chave desconhecida é ignorada; valor não numérico em chave numérica é recusado ("Valor inválido"); membro sem papel admin recusado.
- [ ] FAIL → implementar nos dois backends → PASS → commit.

### Task 3: Imóvel editável e cenários no banco

**Files:** Modify backends + types; Modify `firestore.rules` (leitura de `properties/{id}/scenarios/{sid}` para quem lê o imóvel); Test contrato + `tests/firebase-rules.test.ts`

**Interfaces — Produces:**
- `Property` ganha `area: number | null`, `address: string | null`, `notes: string`.
- `Scenario = { id: string; name: string; input: QuickInput; updated_at: string }`.
- `Backend.getProperty(id): Promise<Property | null>` (null se não pode ver).
- `Backend.updateProperty(id, patch: Partial<Pick<Property, "name"|"kind"|"city"|"uf"|"address"|"area"|"objective"|"modality"|"notes">>): Promise<void>`.
- `Backend.listScenarios(propId): Promise<Scenario[]>` (cria "Base" com `QUICK_DEFAULTS` + objetivo/modalidade do imóvel se não houver nenhum).
- `Backend.saveScenario(propId, s: { id?: string; name: string; input: QuickInput }): Promise<Scenario>` (máx. 8: "Limite de 8 cenários por imóvel.").
- `Backend.deleteScenario(propId, id): Promise<void>` (recusa o último: "O imóvel precisa de pelo menos um cenário.").

- [ ] Testes de contrato para cada método, incluindo outro usuário (`getProperty` null, escrita recusada), 9º cenário recusado e exclusão do último recusada. Regras: membro lê cenário; outra conta não; ninguém escreve.
- [ ] FAIL → implementar → PASS (`pnpm test:all`) → commit.

### Task 4: Componente da Calculadora

**Files:** Create `src/components/calc/QuickCalculator.tsx`, `src/components/calc/fields.ts`, `src/components/calc/Results.tsx`, `src/components/calc/Verdict.tsx`

**Interfaces — Produces:** `<QuickCalculator value={QuickInput} onChange={(v: QuickInput) => void} ctxParams={Record<string, unknown>} goals={Goals} readOnly?: boolean />`. Seções e campos iguais ao `vCalc()` do v9 (objetivo; compra; imóvel e valores; reforma por CUB/valor fechado; custos da compra com valor automático como placeholder; carregamento; financiamento; venda e impostos). Resultado ao lado (pegajoso no computador, abaixo no celular): investimento total, lucro líquido, ROI, ROI anual, margem, resultado após banco, lance máximo para a meta, venda de empate, veredito com as metas que faltam, composição do investimento e avisos (`quickNotes`).

- [ ] Verificado pelo E2E da Task 6 (componente sem lógica própria de cálculo).

### Task 5: Ficha do imóvel

**Files:** Create `src/app/(app)/imoveis/[id]/page.tsx`, `PropertyHeader.tsx` (form editável), `Scenarios.tsx` (lista, renomear, duplicar, excluir, comparar até 4, gráfico resultado × prazo); server actions em `src/lib/actions/property.ts` (`updatePropertyAction`, `saveScenarioAction`, `deleteScenarioAction`). Lista de imóveis passa a linkar para a ficha.

- [ ] E2E: abrir ficha, editar área e cidade (persistem após recarregar), mudar preço do cenário Base e salvar, duplicar como "Lance agressivo", comparar os dois (tabela com melhor valor destacado), excluir um; usuário de outra conta recebe 404.

### Task 6: Calculadora avulsa e Configurações

**Files:** Create `src/app/(app)/calculadora/page.tsx` (+ cliente com rascunho em `localStorage["flipos-calc-draft"]`, botão "Criar imóvel com este cenário"), `src/app/(app)/configuracoes/page.tsx` (metas + parâmetros P0 agrupados por PL, com o padrão como placeholder). Rail habilita Calculadora e Configurações.

- [ ] E2E: calcular na avulsa, apagar o preço (sem NaN), criar imóvel → cai na ficha com o cenário; no grátis com 1 ativo mostra o limite e o rascunho continua; em Configurações mudar meta de margem para 30% e ver o lance máximo cair na calculadora.
- [ ] `pnpm test:all && pnpm test:e2e && pnpm build` → commit → push.
