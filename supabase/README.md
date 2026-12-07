# Banco (Supabase, região sa-east-1)

- Migrações em `migrations/`, aplicadas em ordem. Testadas em PGlite por `tests/db/` (`pnpm test db`).
- Para o projeto real: `npx supabase link --project-ref <ref>` e `npx supabase db push`.
- Regras: toda tabela tem `org_id` + RLS; o plano (`orgs.plan`) só muda pelo servidor; o limite do grátis é checado por gatilho no banco.
