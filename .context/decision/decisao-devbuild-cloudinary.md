---
id: decisao-devbuild-cloudinary
related:
  - id: auditoria-pre-dev-2026-08
    type: decision
status: active
summary: "Dono do projeto decidiu: (b) Development Build desde o dia zero — Expo
  Go não é mais obrigatório, libera MapLibre e push; e manter Cloudinary para
  imagens. Ambas propagadas nos docs."
tags:
  - adr
  - devbuild
  - expo
  - maplibre
  - cloudinary
  - push
title: ADR-025 (Development Build) e ADR-026 (Cloudinary)
type: decision
updated: 2026-08-20
---
# Decisões de ambiente (2026-08-20)

## ADR-025 — Development Build (EAS) desde o dia zero
- Expo Go **deixa de ser obrigatório**. MVP roda em Development Build.
- Libera **MapLibre React Native** (mapa vetorial no MVP) — substitui o paliativo `react-native-maps` (ADR-024 supersedida).
- Libera **push remoto** (expo-notifications + FCM). Fan-out amplo do LOST_ALERT ainda depende de Cloud Functions (Fase 2); derivação local segue como base. ADR-021 essencial mantido.
- **ADR-001 permanece**: sem Cloud Functions; atomicidade via Transactions + Rules.
- Regra "compatível com Expo Go" → "compatível com Expo SDK 54 (Dev Build)" em tech-stack/ai-rules/coding-standards/HANDOFF.
- Requer perfil `development` em `eas.json` + distribuição do Dev Build.

## ADR-026 — Imagens no Cloudinary
- Upload unsigned via Upload Preset; API Secret nunca no app. Pasta `animap/posts/{userId}/...`.
- Firebase Storage não é usado para imagens; regra de photo-path descartada.
- Já estava implementado (StorageService) e documentado (CHANGELOG 2026-07-05); ADR-026 formaliza.

## Ambiente de dev
- JDK 17 (Temurin) instalado em `C:\Users\victo\.jdks\jdk-17.0.20+8` para o emulador do Firestore (sistema tinha só Java 8). Não commitar; nota interna.

## Pendências ligadas
- LOCAL-17 (Mapa) desbloqueado → MapLibre.
- LOCAL-6 (rules + emulador) em execução com o JDK 17.