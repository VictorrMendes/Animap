---
id: rules-testing-harness
related:
  - id: decisao-devbuild-cloudinary
    type: decision
  - id: social-interactions-and-rate-limit
    type: feature
status: active
summary: firestore.rules.test.js roda via `npm run test:rules`
  (scripts/test-rules.mjs → firebase emulators:exec + jest). 30 testes passando.
  Requisitos de ambiente específicos do Windows desta máquina.
tags:
  - testes
  - security-rules
  - emulador
  - firebase
  - windows
title: Harness de teste das Security Rules (emulador) — como rodar
type: component
updated: 2026-08-20
---
# Rodar os testes das Security Rules

`npm run test:rules` → `scripts/test-rules.mjs` boota o emulador do Firestore e roda `jest --config jest.rules.config.js`. Suíte: `firestore.rules.test.js` (30 casos ALLOW/DENY). Estado atual: **30/30 verdes**.

## Requisitos de ambiente (máquina Windows do dev)
- **Java 21+** obrigatório (firebase-tools 15.x). A máquina tinha só Java 8. JDK portátil instalado em `C:\Users\victo\.jdks\jdk-21.0.12+8` (o runner aponta pra ele automaticamente; não mexe no PATH global).
- **Jar do emulador** baixado em `~/.cache/firebase/emulators/cloud-firestore-emulator-v1.22.0.jar` (via `npx firebase-tools setup:emulators:firestore`).
- **Porta 9080** (não 8080): a faixa 8035–8134 está **reservada pelo Windows/Hyper-V** (`netsh int ipv4 show excludedportrange protocol=tcp`) — bind em 8080 falha com "port not open". Configurado em `firebase.json`.

## Correções aplicadas nesta sessão (working tree, não commitadas)
- `scripts/test-rules.mjs`: comando do jest entre aspas (senão `--runInBand` vaza pro emulators:exec); JDK path 17→21.
- `firebase.json`: emulador firestore host 127.0.0.1 porta 9080.

## Cobertura
posts (animalId proibido/write-once, createdAt anti-forja, ADOPTION+HIDDEN, rate limit), likes (C2 binding), follows (C3 dupla-contagem + hardening), usernames (unicidade), notifications (LOST_ALERT/self), matchSuggestions (caseOwner derivado + anti auto-confirm), savedPosts.