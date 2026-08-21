---
id: user-account-management
status: active
title: Gerenciamento de Conta de Usuário (Exclusão e Username)
type: feature
updated: 2026-08-20
---
O `UserService` implementa operações críticas de conta (exclusão e troca de nome de usuário) via transações atômicas:
- A reserva e troca de nome de usuário é feita operando na coleção `usernames/{usernameLowercase}` garantindo que não há duplicidade de username no sistema (segundo ADR-022).
- A exclusão de conta engloba não apenas apagar `users/{uid}`, mas sim apagar em lotes os posts, `lostDetails`, `adoptionDetails` e liberar a chave na coleção `usernames` do usuário, garantindo a privacidade e compliance com LGPD. O delete é batch e não via Cloud Functions.