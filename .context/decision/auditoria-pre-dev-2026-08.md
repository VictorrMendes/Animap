---
code_refs:
  - docs/architecture-decisions.md
  - docs/CHANGELOG.md
  - docs/security.md
  - docs/data-model.md
id: auditoria-pre-dev-2026-08
status: active
summary: "Auditoria externa completa de HANDOFF + docs/ antes do início do dev.
  Resolveu 2 bloqueadores (escalada de privilégio no match; MapLibre×Expo Go) e
  ~25 falhas via 6 novas ADRs, todas propagadas. Prontidão para dev: 5→8.5.
  Pendência: aprovar timing do Development Build."
tags:
  - auditoria
  - seguranca
  - arquitetura
  - adr
  - mvp
title: Auditoria de arquitetura & segurança pré-desenvolvimento (ADR-019 a 024)
type: decision
updated: 2026-08-20
---
# Auditoria pré-desenvolvimento — AniMap

Data: 2026-08-20 · Escopo: `HANDOFF.md` + 13 docs de `docs/` lidos integralmente, tratados como um sistema único.

## Bloqueadores resolvidos

- **F1 (crítico) — Escalada de privilégio no match.** `caseOwnerId` era escolhido livremente pelo cliente → atacante criava sugestão entre Posts de terceiros, se declarava dono e auto-confirmava o vínculo (irreversível por ADR-006). **Resolvido por ADR-019**: id determinístico `{postAId}_{postBId}` (postA = mais antigo), `caseOwnerId` derivado e validado por `get()`, `animalId` write-once.
- **F2 (crítico) — MapLibre incompatível com Expo Go.** `@maplibre/maplibre-react-native` é nativa, não roda no Expo Go, mas o doc exigia Expo Go puro no MVP. **Resolvido por ADR-024**: MVP usa `react-native-maps` + tiles OSM; MapLibre só na Fase 2 (Dev Build).

## Novas ADRs (todas propagadas)

| ADR | Decisão |
| --- | ------- |
| 019 | Integridade do match: id determinístico, caseOwnerId derivado, animalId write-once |
| 020 | PostStatus imutável após a criação (corrigir = excluir e recriar) |
| 021 | LOST_ALERT derivado no cliente no MVP (nunca persistido em `notifications`) |
| 022 | Unicidade de username via coleção de reserva `usernames/{usernameLowercase}` |
| 023 | Feed "seguindo": chunks de 30 + cursor por chunk + merge no FeedService |
| 024 | Mapa MVP com react-native-maps; MapLibre na Fase 2 |

## Correções médias/baixas (no doc, sem ADR)
rate limit em `rateLimits/{uid}` (evita hot document); nota de transactions offline; MatchSuggestionCard alinhado à regra de leitura; cores de status com hex; ícones completos de Species (13); deps de fonte Inter + Material Symbols; contato opcional p/ FOUND + seção LGPD; `postsCount` com produtor; índice/regra de `comments`; tabela de limites de texto; SNOOZED via query; validação de origem das fotos; `Species` (era `AnimalSpecies`); `locationVisibility` em UPPER_SNAKE_CASE; `createdAt == request.time`.

## Documentos alterados
`architecture-decisions.md`, `data-model.md`, `security.md`, `services.md`, `tech-stack.md`, `architecture.md`, `design-system.md`, `coding-standards.md`, `briefing.md`, `performance.md`. Criado `docs/CHANGELOG.md`. Estado: nenhum documento contradiz outro.

## Pendências abertas (cards no taskboard)
- **LOCAL-5** — DECISÃO do timing do Development Build (reverte "Expo Go puro"; destrava push+MapLibre+alerta). **Único bloqueador restante.**
- **LOCAL-6** — Implementar + testar Security Rules no emulador (primeiro artefato de código; coração do ADR-001).
- **LOCAL-7** — Script de reconciliação de contadores desnormalizados.
- **LOCAL-8** — Política de retenção de notifications.

## Notas de ambiente
- MVP sem Cloud Functions (ADR-001): toda atomicidade é Firestore Transaction no cliente + Security Rules. Plano Spark suficiente.
- Firebase MCP conectado; `sirius` e `taskboard` exigiram ajuste de `.mcp.json` (paths/`${workspaceFolder}`).