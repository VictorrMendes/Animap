---
id: fixes-likes-comments
status: active
tags:
  - bugfix
  - likes
  - firestore-rules
  - comments
title: Fixes de Like e Comentários (Deploy Rules & RateLimit)
type: decision
updated: 2026-08-20
---
## Ajustes Resolvidos - Likes e Comentários

1. **Bug do Like e Firestore Rules:** O erro `Missing or insufficient permissions` ao curtir/descurtir foi resolvido fazendo o deploy das regras do Firestore para produção (`npx firebase deploy --only firestore:rules`). O `RateLimitService` também foi modificado para não quebrar a transação ao ler objetos pendentes criados via `serverTimestamp()`, que não possuem a função `.toMillis()`.

2. **Ícone de Comentário:** O ícone de comentários ao lado do like (em `PostFooter.tsx`) foi transformado num botão clicável. No Feed, ele navega para `PostDetailScreen`. Em `PostDetailScreen`, foi adicionado um `useRef<TextInput>` para que, ao clicar, o input texto seja focado automaticamente.

Esses ajustes foram documentados nas tasks `LOCAL-50` e `LOCAL-51`.