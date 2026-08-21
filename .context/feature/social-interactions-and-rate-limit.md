---
id: social-interactions-and-rate-limit
status: active
title: Interações Sociais e Limite de Taxa (Rate Limit)
type: feature
updated: 2026-08-20
---
Todas as interações sociais (Like, Comment, Follow) funcionam sob transações atômicas no Firestore para evitar Cloud Functions (ADR-001). Cada transação:
1. Valida leitura.
2. Escreve a entidade correspondente.
3. Incrementa/decrementa os contadores da entidade alvo (ex: `likesCount`, `commentsCount`).
4. Cria notificação simultaneamente para o alvo se não for o próprio usuário.

O sistema possui um controle de Spam (Rate Limiting) implementado via `RateLimitService` para proteger contra escritas massivas:
- As janelas limitam postagens (10/h), comentários (30/h), curtidas (60/m) e seguidores (100/d).
- A checagem é dividida em 'Soft Check' (antes de abrir a transaction) e 'Atomic Apply' (atualização da coleção local `rateLimits/{uid}` dentro da transação).