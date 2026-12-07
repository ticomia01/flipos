# FlipOS comercial — Fase 0 (Fundação) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar a base SaaS do FlipOS comercial: app Next.js com o design aprovado, motor de cálculo do v9 portado para TypeScript e provado contra o v9, banco multi-conta com RLS e limite do plano grátis, login e cadastro do primeiro Imóvel.

**Architecture:** Next.js (App Router) na Vercel; Supabase Postgres sa-east-1 com `org_id` + RLS em toda tabela; o motor de cálculo é TypeScript puro em `src/engine/` (sem React, sem banco), recebendo um `Ctx` com parâmetros da conta, catálogo e data de hoje, para rodar igual no servidor, no navegador e nos testes. Migrações SQL em `supabase/migrations/` são testadas em PGlite (Postgres em WASM) com um `auth.uid()` simulado, sem Docker.

**Tech Stack:** Next.js 16, React 19, TypeScript, Tailwind CSS 4, Supabase (`@supabase/ssr`, `@supabase/supabase-js`), Vitest, Playwright, PGlite, pnpm.

**Spec:** `docs/specs/plano-comercial.md` (export do Claude Doc "Plano do app comercial FlipOS"). Fonte do motor: `/mnt/project-files/flipos/app/src/1-core.js`, `2-engine.js`, `7-calc.js` (FlipOS v9). Design: `/mnt/project-files/flipos/app/src/base.css`.

Fases seguintes (planos separados, um por subsistema, escritos ao fim desta): 1a Imóvel com fases + Calculadora unificada; 1b Avaliar (diligência, teto de lance); 1c Obra (cômodos, orçamento A/B/C, realizado, diário); 1d Radar; 1e Junta de IA BYOK; 1f Planos e cobrança Asaas.


> **Atualização 07/12/2026 — backend trocado para Firebase (decisão do Turchi).** Tasks 1–8 seguem como escritas. Task 9 virou: `firestore.rules` (só leitura para membros e convidados, nenhuma escrita pelo navegador), `firestore.indexes.json`, `src/lib/backend/firestore.ts` (escritas pelo Admin SDK em transações que conferem papel e limite do grátis) e os testes `tests/lib/backend-contract.test.ts` + `tests/firebase-rules.test.ts` no emulador (`pnpm test:all`). Task 10 virou: Firebase Auth (Google por popup e link por e-mail) → `/api/session` cria o cookie `__session` (Admin `createSessionCookie`) → `getBackend()` valida com `verifySessionCookie`. Hospedagem: Firebase App Hosting (`apphosting.yaml`), região southamerica-east1. O texto abaixo sobre Supabase/PGlite/RLS fica como histórico.

## Global Constraints

- Todo texto de interface em português do Brasil; valores em `pt-BR` (`R$ 1.234`, `12,5%`, datas `dd/mm/aaaa`).
- Fonte única Inter Tight; contraste por peso 200 × 700/800; linhas de 0,5 / 1 / 2 px.
- Paleta: teal `#1e7883`, sálvia `#a9bdbb`, coral `#ee7256` (claro: `#9b3a25` para texto coral). Alertas sempre em coral, nunca vermelho. Temas Claro / Escuro / Auto.
- Firebase na região `southamerica-east1`; todo documento de dados tem `orgId`; escritas só pelo servidor.
- Plano grátis: 1 usuário, 1 imóvel ATIVO (fases de Oportunidade a À venda); arquivados (Vendido, Descartado) não contam.
- IA só BYOK; nenhuma chave de IA chega ao navegador (fora do escopo desta fase, mas nenhuma tabela desta fase guarda chave).
- A IA nunca calcula lucro: todo número vem de `src/engine/`.
- Valores fiscais padrão (P0 do v9): ITBI DF 2% usado / 1% novo; ITBI SP 3% sobre max(preço, valor venal de referência); cartório 1,5% (0,8% leilão judicial); leiloeiro 5%; IR PF por faixas 15% até R$ 5 mi, 17,5% até 10 mi, 20% até 30 mi, 22,5% acima; isenção único imóvel até R$ 440 mil; PJ presumido PIS 0,65% + COFINS 3% + IRPJ 15% sobre 8% (+10% sobre o que passar de R$ 60 mil) + CSLL 9% sobre 12%; dividendos 10% retidos acima de R$ 50 mil/mês por sócio. CUB-DF padrão R$ 2.416,66.
- Fórmula da planilha do Turchi: reforma = (área seca × 0,8 + área molhada × 1,2) × CUB × 1,5 × tipologia × padrão × turno; tipologia residencial 1 / comercial 1,25; padrão baixo 0,8 / médio 1 / alto 1,2; turno diurno 1 / noturno 1,2.
- Corrigir o que o v9 tinha fixo: no `quickCalc`, os impostos PJ usam os parâmetros (`pis`, `cofins`, `presIR`, `presCS`), não 3,65% fixo. Essa é a única divergência intencional do v9 e o teste de ouro a declara.

## Review Focus

1. **Número digitado com vírgula ou ponto de milhar** ("1.234,56", "450 mil" não): `parseBRL("1.234,56") === 1234.56`, `parseBRL("") === null`; nunca NaN na tela. → Task 3.
2. **Campos vazios ou zero** (área 0, venda 0, prazo 0): o motor não devolve `NaN`/`Infinity`; ROI e margem viram 0 e `mao`/`breakEven` viram `null`. → Tasks 6 e 7.
3. **Usuário de duas contas** vê só os dados da conta escolhida; convidado de um imóvel não vê os outros imóveis da conta. → Task 9.
4. **Burlar o limite do grátis** inserindo o 2º imóvel ativo direto pela API, ou reativando um arquivado: o banco recusa. Arquivar libera a vaga. → Task 9.
5. **Leilão judicial e ITBI de SP**: cartório 0,8% no judicial; base do ITBI SP é o maior entre preço e valor venal. → Task 6.

---

## File Structure

```
package.json, pnpm-lock.yaml, tsconfig.json, next.config.ts, vitest.config.mts, playwright.config.ts, .env.example
src/app/layout.tsx              fonte, tema, grão
src/app/globals.css             importa tokens + tailwind
src/app/(auth)/entrar/page.tsx  login Google + link mágico
src/app/auth/callback/route.ts  troca code por sessão
src/app/(app)/layout.tsx        trilho lateral + topo móvel
src/app/(app)/painel/page.tsx
src/app/(app)/imoveis/page.tsx  lista + criar imóvel
src/app/(app)/onboarding/page.tsx  cria a conta
src/proxy.ts                    renova sessão, protege rotas (Next 16: proxy no lugar de middleware)
src/styles/tokens.css           variáveis do base.css aprovado
src/components/ui/*             Button, Field, MoneyInput, ThemeToggle, Rail
src/lib/supabase/{server,browser,proxy}.ts
src/lib/actions/{org,property}.ts   server actions
src/engine/format.ts            moeda, %, datas, parseBRL
src/engine/params.ts            P0, PL, cascata prm()
src/engine/catalog.ts           CATS, CATALOG, TPL0, ROOM_DEF, FINISH
src/engine/geometry.ts          geo(), evalQ()
src/engine/budget.ts            itemCalc(), projectCalc()
src/engine/tax.ts               irPF(), acqCosts(), pjTaxes()
src/engine/viability.ts         viab(), irr(), solve(), mao(), mao70(), breakEven()
src/engine/quick.ts             quickCalc(), quickMao(), quickBreakEven(), reformaCub()
src/engine/types.ts             Project, Room, Item, Deal, Ctx, QuickInput
src/engine/index.ts
tests/engine/*.test.ts
tests/golden/v9-harness.ts      roda o JS do v9 em node:vm
tests/golden/fixtures/*.json    projetos de entrada
tests/golden/golden.test.ts
tests/db/pglite.ts              sobe PGlite, cria schema auth falso, aplica migrações
tests/db/*.test.ts
tests/e2e/*.spec.ts
supabase/config.toml
supabase/migrations/0001_tenancy.sql
supabase/migrations/0002_properties.sql
supabase/migrations/0003_entitlements.sql
docs/specs/plano-comercial.md
```

---

### Task 1: Esqueleto do projeto

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.mts`, `playwright.config.ts`, `.env.example`, `.gitignore`, `src/app/layout.tsx`, `src/app/page.tsx`, `tests/smoke.test.ts`, `README.md`

**Interfaces:**
- Produces: scripts `pnpm dev`, `pnpm build`, `pnpm test` (vitest run), `pnpm test:e2e` (playwright), `pnpm typecheck` (tsc --noEmit), `pnpm lint`. Alias `@/*` → `src/*`.

- [ ] **Step 1:** `pnpm create next-app@latest . --ts --tailwind --app --src-dir --eslint --import-alias "@/*" --use-pnpm --no-turbopack=false` e adicionar `vitest`, `@vitejs/plugin-react`, `@playwright/test`, `@electric-sql/pglite`, `@supabase/ssr`, `@supabase/supabase-js`, `zod`.
- [ ] **Step 2:** Escrever `tests/smoke.test.ts`: `expect(1 + 1).toBe(2)` e `import("@/engine/index")` resolve (arquivo vazio exportando `VERSION = "0.1.0"`).
- [ ] **Step 3:** Rodar `pnpm test && pnpm typecheck && pnpm build`. Esperado: tudo passa.
- [ ] **Step 4:** `.env.example` com `NEXT_PUBLIC_SUPABASE_URL=`, `NEXT_PUBLIC_SUPABASE_ANON_KEY=`, `SUPABASE_SERVICE_ROLE_KEY=`, `NEXT_PUBLIC_SITE_URL=http://localhost:3000`.
- [ ] **Step 5:** Commit `chore: esqueleto Next.js + Vitest + Playwright`.

### Task 2: Design system (tokens do FlipOS Minimal)

**Files:**
- Create: `src/styles/tokens.css`, `src/components/ui/ThemeToggle.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/Field.tsx`, `src/app/dev/ui/page.tsx` (vitrine)
- Modify: `src/app/globals.css`, `src/app/layout.tsx`
- Test: `tests/design/palette.test.ts`, `tests/e2e/theme.spec.ts`

**Interfaces:**
- Produces: variáveis CSS `--bg --panel --ink --mid --dim --line --line2 --sig --sigt --teal --tealt --sage` (valores copiados de `base.css`, escuro em `:root`, claro em `[data-theme=light]` e `prefers-color-scheme`); classes Tailwind `bg-panel text-ink text-mid border-line text-sig text-teal`; `<ThemeToggle />` que grava `localStorage["flipos-theme"]` = `"light" | "dark" | "auto"` e aplica `data-theme` no `<html>` antes da pintura (script inline em `layout.tsx`); grão via `body::after` igual ao base.css; Inter Tight via `next/font/google` pesos 200–800.

- [ ] **Step 1: Teste da paleta** — `palette.test.ts` lê todos os `.css` e `.tsx` de `src/` e falha se achar vermelho puro: regex `/#(f00|ff0000|e53935|dc2626|ef4444|b91c1c)\b|\b(text|bg|border)-red-/i`. Também confere que `tokens.css` contém `#1e7883`, `#a9bdbb`, `#ee7256`.
- [ ] **Step 2:** Rodar, esperar FAIL (tokens.css não existe).
- [ ] **Step 3:** Implementar tokens, layout e componentes.
- [ ] **Step 4: E2E do tema** — `theme.spec.ts`: abre `/dev/ui`, clica "Claro", `html[data-theme=light]`; recarrega e continua claro; clica "Auto", atributo removido.
- [ ] **Step 5:** `pnpm test && pnpm test:e2e theme` passam. Commit `feat(ui): tokens do FlipOS Minimal e seletor de tema`.

### Task 3: Formatação e leitura de números brasileiros

**Files:**
- Create: `src/engine/format.ts`, `src/components/ui/MoneyInput.tsx`
- Test: `tests/engine/format.test.ts`

**Interfaces:**
- Produces: `brl(v: number, decimals?: 0|2): string`, `pct(v: number | null): string` (`null`/não finito → `"—"`), `num(v: number, d?: number): string`, `kBRL(v: number): string` (`"1,2 mi"`, `"450 mil"`), `parseBRL(s: string): number | null`, `fmtDate(iso: string): string`, `addDays(iso: string, n: number): string`, `addMonths(iso: string, n: number): string`, `daysBetween(a: string, b: string): number`, `sum<T>(xs: T[], f: (x: T) => number): number`. `<MoneyInput value={number|null} onChange={(v: number|null) => void} />` aceita "1.234,56" e mostra formatado ao sair do campo.

- [ ] **Step 1: Testes**
```ts
expect(parseBRL("1.234,56")).toBe(1234.56)
expect(parseBRL("R$ 450.000")).toBe(450000)
expect(parseBRL("12,5")).toBe(12.5)
expect(parseBRL("1234.56")).toBe(1234.56)   // ponto único com 2 casas = decimal
expect(parseBRL("")).toBeNull()
expect(parseBRL("abc")).toBeNull()
expect(brl(1234.5)).toBe("R$ 1.235")        // espaço do Intl normalizado para espaço comum nos testes
expect(brl(1234.5, 2)).toBe("R$ 1.234,50")
expect(pct(0.125)).toBe("12,5%"); expect(pct(NaN)).toBe("—")
expect(kBRL(1_250_000)).toBe("1,25 mi"); expect(kBRL(450_000)).toBe("450 mil")
expect(addMonths("2026-01-31", 1)).toBe("2026-03-03") // mesmo comportamento do v9 (Date.setMonth)
expect(daysBetween("2026-01-01", "2026-03-01")).toBe(59)
```
- [ ] **Step 2:** FAIL. **Step 3:** implementar (Intl `pt-BR`; datas ao meio-dia local como no v9). **Step 4:** PASS. **Step 5:** Commit `feat(engine): formatação pt-BR e parseBRL`.

### Task 4: Parâmetros em cascata e catálogo

**Files:**
- Create: `src/engine/types.ts`, `src/engine/params.ts`, `src/engine/catalog.ts`
- Test: `tests/engine/params.test.ts`

**Interfaces:**
- Produces:
  - `type ParamKey = keyof typeof P0`; `P0` e `PL` copiados literalmente de `1-core.js`.
  - `type Ctx = { orgParams: Partial<Record<ParamKey, number|string>>; catalogOverrides: Record<string, number | { p?: number; mo?: number }>; customCatalog: CatalogItem[]; templates?: Record<string, [string, string][]>; today: string; supplierName?: (id: string) => string | undefined }`
  - `prm(ctx: Ctx, project: Project | null, key: ParamKey): number | string` — projeto → conta → P0, ignorando `null`, `undefined` e `""`.
  - `CATS`, `CATN`, `CATALOG`, `PERDA_CATS`, `FINISH_CATS`, `FINISH`, `ROOM_TYPES`, `QCODES`, `TPL0`, `GEN_TPL`, `ROOM_DEF`, `MODS`, `STRUCT` copiados de `1-core.js`.
  - `catItem(ctx: Ctx, key: string): CatalogItem | null`, `tplFor(ctx: Ctx, type: RoomType): [string, string][]`, `finishOf(f?: string | null): FinishKey | null` (`"medio"` → `"intermediario"`).
  - Tipos `Project`, `Room`, `Opening`, `Item`, `Quote`, `Order`, `Invoice`, `Installment`, `Task`, `Deal`, `Sale` com os mesmos nomes de campo do v9 (`deal.mod`, `deal.arv`, `room.c.t` …), para o teste de ouro aceitar os mesmos JSON.

- [ ] **Step 1: Testes** — `prm(ctx, {params:{cont:5}}, "cont") === 5`; com `params.cont = ""` cai na conta `{cont: 7}` → 7; sem nada → 10. `catItem(ctx,"piso")` = `{p:180, mo:.3, cat:"06"}`; override `{piso: 200}` → p 200; override `{piso:{mo:.5}}` → p 180, mo .5. `catItem(ctx,"inexistente") === null`. `finishOf("medio") === "intermediario"`.
- [ ] **Step 2–4:** FAIL → implementar → PASS. **Step 5:** Commit `feat(engine): parâmetros em cascata e catálogo`.

### Task 5: Geometria, quantidades e orçamento por cômodo

**Files:**
- Create: `src/engine/geometry.ts`, `src/engine/budget.ts`
- Test: `tests/engine/geometry.test.ts`, `tests/engine/budget.test.ts`

**Interfaces:**
- Consumes: Task 4 (`Ctx`, `prm`, `catItem`, tipos).
- Produces:
  - `geo(r: Room): { A; P; W; WR; WP; RD; PO; JA; O; h }` (números).
  - `evalQ(code: string, room: Room | null, p: Project): number` (arredonda a 2 casas; `"A*1.3"`, `"TA"`, `"PT"`…).
  - `itemCalc(ctx: Ctx, p: Project, it: Item): ItemCalc` com os campos `qty, unit, matU, moU, mult, perda, mat, mo, orc, com, ord, pend, billed, paid, prev, dev, off, quotes`.
  - `projectCalc(ctx: Ctx, p: Project): ProjectCalc` com `items, orc, com, paid, prev, mat, mo, contRes, obra, byCat, byRoom, missingQ, phys, fin, openInst, overdue, pendOrders, over, noNF`. Sem cache em propriedade escondida (o v9 usava `__pc`); memoização fica para a UI.
  - `newRoom(type, name?, id?)`, `tplItems(ctx, room)`, `genItems(ctx)` (ids via parâmetro `makeId: () => string` para testes determinísticos).

- [ ] **Step 1: Testes de geometria** — banheiro 1,8 × 2,4, h 2,6, molhado, revH 2,6, porta 0,7×2,1 e janela 0,6×0,6: `A = 4.32`, `P = 8.4`, `O = 1.83`, `W = 20.01`, `WR = 20.01`, `WP = 0`, `RD = 7.7`. Quarto sem aberturas 3×4: `RD = 14`. `evalQ("A*1.3", banheiro) = 5.62`; `evalQ("TA", null, {area: 0, rooms:[q1,q2]})` = soma das áreas; `evalQ("x", …) = 0`.
- [ ] **Step 2: Testes de orçamento** — item `piso` no quarto 3×4 (12 m², padrão intermediário, perda 8%, BDI 0): `mat = 12 × 1.08 × 180 × 0.7 = 1632.96`, `mo = 12 × 54 = 648`, `orc = 2280.96`. Mesmo item com `room.svc.piso = "nao"` → `orc = 0`, `off = true`. Padrão `alto` multiplica só o material das categorias de acabamento (06, 08, 09, 10, 11). Pedido aprovado de R$ 3.000 e nota de R$ 2.000 com metade das parcelas pagas → `com = 3000`, `paid = 1000`, `prev = 3000`. Contingência 10% incide só sobre `max(0, orc − com)`. Curva ABC: primeiro item é sempre "A".
- [ ] **Step 3:** FAIL → **Step 4:** portar de `2-engine.js` trocando `prm(p,k)` por `prm(ctx,p,k)`, `S.suppliers` por `ctx.supplierName`, `today()` por `ctx.today` → PASS.
- [ ] **Step 5:** Commit `feat(engine): geometria e orçamento por cômodo`.

### Task 6: Impostos, aquisição e viabilidade

**Files:**
- Create: `src/engine/tax.ts`, `src/engine/viability.ts`
- Test: `tests/engine/tax.test.ts`, `tests/engine/viability.test.ts`

**Interfaces:**
- Consumes: Tasks 4–5.
- Produces: `irPF(gain: number): number`; `acqCosts(ctx, p, price): AcqCosts` (`leil, itbi, rate, itbiBase, cart, adv, deb, corrC, desoc, acq`); `monthsOf(p): {desocM, obraM, vendaM, M}`; `viab(ctx, p, o?: {price?, arv?, months?, obra?, pc?}): Viability` (todos os campos do v9, incluindo `cf` e `irrA: number | null`); `irr(cf: number[]): number | null`; `solve(f, lo, hi): number | null`; `mao(ctx,p,pc)`, `mao70(ctx,p,pc)`, `breakEven(ctx,p,pc)`, `realized(ctx,p,pc)` → `number | null` / `Viability | null`.

- [ ] **Step 1: Testes**
```ts
expect(irPF(0)).toBe(0)
expect(irPF(100_000)).toBe(15_000)
expect(irPF(6_000_000)).toBeCloseTo(5e6*.15 + 1e6*.175)
// DF usado, mercado, preço 500 mil: ITBI 10.000, cartório 7.500, certidões 2.500
// DF novo: ITBI 1% = 5.000
// SP, preço 500 mil, valor venal 620 mil: itbiBase 620.000, ITBI 18.600
// leilão judicial, preço 300 mil: leiloeiro 15.000, cartório 2.400 (0,8%), advogado 10.000
// leilão extrajudicial ocupado, desocC 15.000: desoc 15.000; não ocupado: 0
```
  Viabilidade PJ, venda 800 mil: `pis = 5.200`, `cof = 24.000`, `irpj = 64.000×.15 + 4.000×.10 = 10.000`, `csll = 96.000×.09 = 8.640`. PF com `isUnico` e venda 400 mil → `irpf = 0`, `isento` preenchido. Com `deal.arv = 0`: `mao === null`, `margin === 0`, nenhum campo `NaN` (percorrer `Object.values` e checar `Number.isFinite` para números). `irr([-100, 110]) ≈ 0.10`; `irr([100, 100]) === null`.
- [ ] **Step 2–4:** FAIL → portar de `2-engine.js` → PASS.
- [ ] **Step 5:** Commit `feat(engine): impostos PF/PJ, aquisição e viabilidade`.

### Task 7: Calculadora rápida (planilha + leilão + modos morar)

**Files:**
- Create: `src/engine/quick.ts`
- Test: `tests/engine/quick.test.ts`

**Interfaces:**
- Consumes: Tasks 3, 4, 6 (`irPF`, `solve`, `prm`).
- Produces: `type QuickInput` com os campos de `CQ0` de `7-calc.js` (mesmos nomes); `QUICK_DEFAULTS: QuickInput`; `reformaCub(i: QuickInput, cub: number): number`; `quickCalc(ctx: Ctx, i: QuickInput, o?: {preco?, venda?, refF?, obraBudget?: number}): QuickResult` (o modo `refMet: "projeto"` recebe o orçamento por `o.obraBudget`, sem buscar projeto); `quickMao(ctx, i): number | null`; `quickBreakEven(ctx, i): number | null`; `quickNotes(i): [string, string][]` (textos copiados literalmente do v9).

- [ ] **Step 1: Testes**
  - Planilha: seca 60, molhada 20, CUB 2.416,66, rel 1,5, residencial, médio, diurno → `reforma = (48 + 24) × 3624.99 = 260.999,28` (arredondar a 2 casas na asserção). Comercial + alto + noturno multiplica por `1.25 × 1.2 × 1.2 = 1.8`.
  - Flip PF, DF, mercado, preço 500 mil, venda 800 mil: `itbi = 10.000`, `net = bruto − irPF(ganho)`; isUnico com venda 400 mil → `tax = 0`.
  - Flip PJ: `tax` usa `prm(ctx,null,"pis"|"cofins"|"presIR"|"presCS")`; com a conta definindo `cofins: 3`, `pis: .65` o resultado é igual ao fixo do v9 (`venda × .0365 …`); mudando `cofins` para 4 o imposto sobe `venda × 1%`.
  - `obj: "reformar_morar"` → `preco = 0`, `itbi = 0`, `hold = 0`, retorna `valoriz` e `roiRef`.
  - `obj: "comprar_morar"`, financiamento 80% de 500 mil, 11% a.a., 360 meses → parcela Price ≈ `3.809,52` (`toBeCloseTo(…, 0)`).
  - `venda = 0` → `quickMao === null`; `area = 0` não gera `Infinity` (usa `max(1, area)`).
- [ ] **Step 2–4:** FAIL → portar `cqCalc` com a correção PJ → PASS.
- [ ] **Step 5:** Commit `feat(engine): calculadora rápida unificada`.

### Task 8: Teste de ouro contra o v9

**Files:**
- Create: `tests/golden/v9-harness.ts`, `tests/golden/golden.test.ts` (fixtures montadas em memória com o `newProject` do próprio v9 e clonadas para os dois motores), `scripts/copy-v9.sh`
- Copy: `vendor/v9/1-core.js`, `vendor/v9/2-engine.js`, `vendor/v9/7-calc.js` (cópia fiel, para o teste não depender de `/mnt/project-files`)

**Interfaces:**
- Consumes: todo `src/engine/`.
- Produces: `runV9(fixture: {org, project, today}): {pc, viab, mao, breakEven}` e `runV9Quick(input: QuickInput, orgParams): QuickResult` — carregam os três arquivos do v9 num `vm.createContext` com stubs (`document`, `localStorage`, `S.orgs[orgId] = org`, `today = () => fixture.today`, `me = {id:"t"}`).

- [ ] **Step 1:** Fixtures: gerar os projetos com `newProject` do próprio v9 dentro do harness (Apto 402: apartamento DF 8 cômodos, preço 520 mil, venda 820 mil; leilão judicial SP com valor venal; casa PJ com 2 sócios, cotação, pedido aprovado e nota parcelada) e salvar o JSON.
- [ ] **Step 2: Teste** — para cada fixture, todo campo numérico de `projectCalc` (`orc, com, paid, prev, contRes, obra`), de `viab` (`acq, itbi, cart, hold, gross, irpf, taxPJ, net, roi, roiA, margin, irrA`) e `mao`, `breakEven` bate com o v9 com `toBeCloseTo(v9, 2)`. Para as 48 combinações da calculadora (antes: 20 de objetivo × modalidade × PF/PJ × UF), todos os campos batem, **exceto** `tax` em PJ quando os parâmetros fiscais da conta diferem do padrão (caso declarado em Global Constraints).
- [ ] **Step 3:** Rodar `pnpm test golden`. Esperado: PASS. Se algo divergir, corrigir o TypeScript, não o fixture.
- [ ] **Step 4:** Commit `test(engine): ouro contra o FlipOS v9`.

### Task 9: Banco multi-conta com RLS e limite do grátis

**Files:**
- Create: `supabase/config.toml`, `supabase/migrations/0001_tenancy.sql`, `supabase/migrations/0002_properties.sql`, `supabase/migrations/0003_entitlements.sql`, `tests/db/pglite.ts`, `tests/db/tenancy.test.ts`, `tests/db/entitlements.test.ts`

**Interfaces:**
- Produces (SQL):
  - `profiles(id uuid pk references auth.users, name text, avatar_url text, created_at)`
  - `orgs(id uuid pk default gen_random_uuid(), name text not null, plan text not null default 'free' check (plan in ('free','pro')), params jsonb not null default '{}', modules jsonb not null default '{"calculadora":true}', created_by uuid, created_at)`
  - `org_members(org_id, user_id, role text check (role in ('dono','admin','gestor','comprador','financeiro','socio','contador','empreiteiro')), primary key(org_id,user_id))`
  - `org_invites(id, org_id, email citext, role, token text unique, expires_at, accepted_at)`
  - `properties(id uuid pk, org_id uuid not null, name text not null, kind text check (kind in ('apartamento','casa','lote','sala','loja','galpao','rural')), city text, uf text, address text, area numeric, objective text check (objective in ('flip','comprar_morar','reformar_morar')), modality text check (modality in ('mercado','venda_direta','leilao_extra','leilao_judicial')), phase text not null default 'oportunidade' check (phase in ('oportunidade','analise','negociacao','comprado','obra','venda','vendido','descartado')), data jsonb not null default '{}', created_by, created_at, updated_at)`
  - `property_members(property_id, user_id, role text check (role in ('convidado_leitura','convidado_edicao')))`
  - Funções `is_org_member(org uuid) returns boolean`, `org_role(org uuid) returns text`, `can_see_property(prop uuid) returns boolean` (`security definer`, `set search_path = public`).
  - RPC `create_org(p_name text) returns uuid` — cria a conta e o criador como `dono`.
  - `entitlements` como view: `org_id, plan, max_users (free 1 / pro null), max_active_properties (free 1 / pro null)`.
  - Gatilho `enforce_active_property_limit` em `properties` (insert e update de `phase`): fases ativas = todas menos `vendido` e `descartado`; recusa com `raise exception 'LIMITE_PLANO: o plano grátis permite 1 imóvel ativo'` (`errcode 'P0001'`).
  - Gatilho `enforce_member_limit` em `org_members` (insert): no free, só 1 membro.
- Produces (teste): `makeDb(): Promise<{ db: PGlite; as(userId: string | null): Promise<void>; seedUser(email): Promise<string> }>` — cria `schema auth` com `auth.users(id uuid pk, email text)` e `auth.uid()` lendo `current_setting('request.jwt.claim.sub', true)::uuid`, roles `anon`/`authenticated`, aplica as migrações em ordem; `as()` faz `set role authenticated` + `set request.jwt.claim.sub`.

- [ ] **Step 1: Testes de isolamento** — Ana cria conta A, Beto cria conta B; como Ana, `select * from properties` só traz imóveis de A; insert com `org_id` de B falha; Beto não vê `org_members` de A; anônimo não vê nada. Convidado de leitura num imóvel de A vê só esse imóvel e não consegue `update`.
- [ ] **Step 2: Testes do limite** — conta free: 1º imóvel ativo OK; 2º falha com `LIMITE_PLANO`; mudar o 1º para `vendido` e inserir outro OK; tentar reativar o vendido (`phase = 'obra'`) falha; inserir 2º membro falha; conta `pro` aceita 3 imóveis e 3 membros.
- [ ] **Step 3:** `pnpm test db` → FAIL. **Step 4:** escrever migrações → PASS.
- [ ] **Step 5:** Commit `feat(db): contas, membros, imóveis com RLS e limite do grátis`.

### Task 10: Login, conta e primeiro imóvel

**Files:**
- Create: `src/lib/supabase/server.ts`, `src/lib/supabase/browser.ts`, `src/lib/supabase/proxy.ts`, `src/proxy.ts`, `src/app/(auth)/entrar/page.tsx`, `src/app/auth/callback/route.ts`, `src/app/(app)/layout.tsx`, `src/components/ui/Rail.tsx`, `src/app/(app)/onboarding/page.tsx`, `src/app/(app)/painel/page.tsx`, `src/app/(app)/imoveis/page.tsx`, `src/lib/actions/org.ts`, `src/lib/actions/property.ts`, `src/lib/errors.ts`
- Test: `tests/lib/errors.test.ts`, `tests/lib/routes.test.ts`, `tests/e2e/shell.spec.ts`

**Interfaces:**
- Consumes: Task 2 (UI), Task 9 (`create_org`, tabelas).
- Produces: `createServerClient()` / `createBrowserClient()`; `isPublicPath(path: string): boolean` (`/entrar`, `/auth/*`, `/dev/*`, estáticos); `friendlyDbError(e: {message?: string; code?: string}): string` — `LIMITE_PLANO…` → `"O plano grátis permite 1 imóvel ativo. Arquive um imóvel vendido ou descartado, ou passe para o Pro."`, `42501` → `"Você não tem permissão para isso nesta conta."`, resto → `"Não foi possível salvar. Tente de novo."`; server actions `createOrg(name: string)`, `createProperty(input: {name, kind, city, uf, objective, modality})`, `setPropertyPhase(id, phase)`; trilho com Painel, Imóveis, Calculadora (desabilitada "em breve"), Configurações; topo + abas no celular.

- [ ] **Step 1: Testes** — `isPublicPath("/entrar") === true`, `isPublicPath("/painel") === false`; `friendlyDbError` nos três casos acima.
- [ ] **Step 2:** FAIL → implementar → PASS.
- [ ] **Step 3: E2E** com `NEXT_PUBLIC_E2E=1` (cliente Supabase substituído por um falso em memória que expõe as mesmas chamadas usadas pelas actions): sem sessão, `/painel` redireciona para `/entrar`; com sessão sem conta, vai para `/onboarding`; cria "Turchi Invest" e cai no Painel; em Imóveis cria "Apto 402" e ele aparece na lista com fase "Oportunidade"; criar um 2º ativo mostra a mensagem do plano grátis; no celular (390 px) as abas aparecem no topo.
- [ ] **Step 4:** `pnpm test && pnpm test:e2e && pnpm build` passam.
- [ ] **Step 5:** Commit `feat(app): login, conta e cadastro de imóvel`.
- [ ] **Step 6 (precisa das contas do Turchi):** criar projeto Supabase `sa-east-1`, `supabase db push`, configurar Google OAuth e URL do site, deploy na Vercel; verificar login real com a conta Google dele. Sem as contas, a tarefa termina no Step 5 e isso vai para a lista de pendências.
