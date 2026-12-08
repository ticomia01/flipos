# FlipOS

Webapp que acompanha um imóvel do anúncio até a venda: achar, avaliar, comprar, reformar e vender.

- Plano de produto: `docs/specs/plano-comercial.md`
- Planos de implementação: `docs/superpowers/plans/`

## O que já tem

- **Imóveis** com 8 fases (oportunidade → vendido/descartado) e limite do plano grátis.
- **Ficha do imóvel** em três abas:
  - *Negócio e cenários*: dados do imóvel, calculadora unificada com até 8 cenários, comparador e gráfico resultado × prazo.
  - *Avaliar*: diligência com 44 perguntas em 6 disciplinas (peso, bloqueador), índice de risco, pauta copiável, teto de lance sugerido pelo motor e teto decidido.
  - *Obra*: cômodos com medidas e vãos, orçamento por cômodo com orçado / comprometido / pago / previsto (motor do v9), notas com rateio e parcelas, cronograma, diário. Leva o orçamento da obra para o cenário.
- **Calculadora** avulsa que vira imóvel, **Fornecedores** da conta, **Configurações** com metas e parâmetros.

## Onde fica cada coisa

| Pasta | O quê |
| --- | --- |
| `src/engine/` | Motor de cálculo (porta do v9): geometria, orçamento, impostos, viabilidade, calculadora, veredito. Sem React. |
| `src/modules/` | Regras de cada módulo do imóvel (`avaliar/`, `obra/`): tipos, limpeza do que vem do navegador, cálculos próprios. |
| `src/lib/backend/` | Interface `Backend` com duas implementações iguais: `memory.ts` (demonstração e testes) e `firestore.ts` (produção). |
| `src/lib/actions/` | Server actions que as telas chamam. |
| `src/components/` | Componentes de tela (`calc/`, `avaliar/`, `obra/`, `ui/`). |
| `src/app/(app)/` | Rotas: `/painel`, `/imoveis`, `/imoveis/[id]` (+ `/avaliar`, `/obra`), `/calculadora`, `/fornecedores`, `/configuracoes`. |
| `tests/` | Motor, módulos, contrato do backend (memória e emulador) e E2E. |

Para um módulo novo do imóvel: tipo e `clean…()` em `src/modules/<nome>/`, chave em `ModuleData` (`src/lib/backend/types.ts`) e em `CLEANERS` (`validate.ts`), tela com `useModule()`. O backend e as regras do Firestore já servem qualquer módulo.

## Comandos

```bash
pnpm dev          # servidor local
pnpm test         # motor, regras e backend em memória
pnpm test:all     # tudo, incluindo Firestore e regras no emulador (precisa de Java)
pnpm test:e2e     # Playwright (desktop e celular)
pnpm typecheck
pnpm build
```

Sem variáveis do Firebase o app roda em **modo demonstração** (dados em memória, login só com e-mail).

## Firebase

- Auth: Google e link por e-mail. O navegador troca o token por um cookie `__session` em `/api/session`.
- Firestore (southamerica-east1): escritas só pelo servidor, em transações que conferem papel e limite do plano; `firestore.rules` libera só leitura a membros.
- App Hosting: `apphosting.yaml`. Criar o backend com `firebase apphosting:backends:create --location southamerica-east1`.
- Deploy das regras e índices: `firebase deploy --only firestore,storage`.

Copie `.env.example` para `.env.local` para rodar local com um projeto real.
