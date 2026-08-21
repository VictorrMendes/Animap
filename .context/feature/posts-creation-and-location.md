---
id: posts-creation-and-location
status: active
title: Criação de Posts e Resolução de Localização (Privacidade)
type: feature
updated: 2026-08-20
---
A criação de posts (PostService) resolve a localização geográfica antes de persistir no Firestore, garantindo privacidade:
- STREET/ADOPTION: Grava latitude/longitude/geohash exatos, porém, se `locationVisibility` for `HIDDEN` (somente para ADOPTION), a localização não é salva (retorna null).
- LOST/FOUND: A localização é ofuscada (100 a 300 metros da original) via `obfuscateLocation` antes de salvar.
Todo post cria um documento em `posts` e, dependendo do status, um documento relacionado em `lostDetails` ou `adoptionDetails`. Fotos são enviadas previamente ao Cloudinary e armazenadas via URL no array `photoUris`.