# FlipOS

Webapp que acompanha um imóvel do anúncio até a venda: achar, avaliar, comprar, reformar e vender.

- Plano de produto: `docs/specs/plano-comercial.md`
- Planos de implementação: `docs/superpowers/plans/`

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
