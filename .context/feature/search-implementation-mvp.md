---
id: search-implementation-mvp
status: active
title: Implementação da Busca Simples (MVP)
type: feature
updated: 2026-08-20
---
O `SearchService` (ADR-011) foi implementado usando queries nativas do Firestore para busca simples, com o intuito de não adicionar complexidade no MVP:
- A busca por usuários usa filtro de prefixo lexicográfico (`>= prefix` e `< prefix + '\uf8ff'`) aplicado ao campo `username`.
- A busca por posts filtra estritamente por campos discretos (`species` e `status`), limitando nativamente os resultados sem dependência de serviços externos (como Typesense).
- Preparado arquiteturalmente para ser substituído na Fase 2.