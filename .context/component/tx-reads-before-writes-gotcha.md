---
id: tx-reads-before-writes-gotcha
related:
  - id: social-interactions-and-rate-limit
    type: feature
  - id: rules-testing-harness
    type: component
status: active
summary: "Regra do Firestore: TODAS as leituras (tx.get) devem vir antes de
  QUALQUER escrita numa transação. RateLimitService.applyLimitTx faz get+set de
  rateLimits, então deve ser chamado DEPOIS de todos os outros tx.get e antes
  das escritas — senão o SDK lança em runtime."
tags:
  - firestore
  - transactions
  - rate-limit
  - gotcha
  - adr-001
title: "Gotcha: rate limit + transactions (leituras antes das escritas)"
type: component
updated: 2026-08-20
---
# Ordem em transactions com rate limit

O client SDK do Firestore exige **todas as leituras antes de qualquer escrita** numa `runTransaction`. Violar lança em runtime: *"Firestore transactions require all reads to be executed before all writes."*

`RateLimitService.applyLimitTx(tx, uid, action)` faz **`tx.get` + `tx.set`** do `rateLimits/{uid}`. Portanto:

- ✅ Chamar `applyLimitTx` **depois** de todos os outros `tx.get` (like/post/follow/comment) e **antes** das escritas.
- ❌ Nunca chamá-lo no topo da transação seguido de outros `tx.get`.

**Bug encontrado e corrigido (2026-08-20):** `LikeService.togglePostLike`/`toggleCommentLike`, `FollowService.toggleFollow` e `CommentService.addComment` chamavam `applyLimitTx` **antes** dos `tx.get` → toda curtida/comentário/follow lançaria em runtime. Reordenado. Os testes de rules não pegam isso (escrevem docs direto, não via service) — só um teste de fluxo do service no emulador pegaria.

Qualquer novo Service que use rate limit + transaction deve seguir esta ordem.