# FlipOS

Webapp que acompanha um imóvel do anúncio até a venda: achar, avaliar, comprar, reformar e vender.

- Plano de produto: `docs/specs/plano-comercial.md`
- Planos de implementação: `docs/superpowers/plans/`

## Comandos

```bash
pnpm dev          # servidor local
pnpm test         # testes unitários, motor, banco (PGlite)
pnpm test:e2e     # Playwright (desktop e celular)
pnpm typecheck
pnpm build
```

Copie `.env.example` para `.env.local` e preencha com o projeto Supabase (região sa-east-1).
