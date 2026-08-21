# AniMap — Changelog da Documentação

**Documento:** `docs/CHANGELOG.md`
**Status:** Oficial — registro histórico

---

## 1. Objetivo

Este arquivo registra **mudanças na documentação** do AniMap (não no código). Com o projeto sendo desenvolvido por múltiplas sessões de IA (ChatGPT e Claude) ao longo de meses, este changelog evita regressões documentais — uma IA reintroduzir uma decisão já revertida, ou editar um doc sem propagar aos demais.

Regras:

* Toda alteração que alcance uma decisão arquitetural (nova ADR, mudança de enum, mudança de regra de segurança, troca de biblioteca) **deve** ter uma linha aqui.
* Correções triviais de texto (typos, formatação) não precisam ser registradas.
* Formato de data: `AAAA-MM-DD`. Versão semântica por documento é opcional; a data + resumo é obrigatória.
* Entrada mais recente no topo.
* Sempre que registrar uma ADR nova, listar **todos** os documentos propagados (a regra de ouro do projeto: nenhuma mudança arquitetural isolada).

---

## 2. Histórico

### 2026-08-20 — Decisões de ambiente: Development Build (ADR-025) + formalização Cloudinary (ADR-026)

Decisões do dono do projeto na fase de execução:

- **ADR-025 — Development Build (EAS) desde o dia zero.** Expo Go deixa de ser obrigatório. Libera **MapLibre** (mapa vetorial no MVP, substituindo o paliativo `react-native-maps` do ADR-024) e **push remoto**. Supersede parcialmente ADR-012/024 e revê ADR-021 (fan-out amplo do `LOST_ALERT` segue dependente de Cloud Functions / Fase 2; ADR-001 permanece). Propagado em: `HANDOFF.md`, `tech-stack.md`, `architecture.md`, `design-system.md`, `services.md`, `performance.md`, `ai-rules.md`, `coding-standards.md`, `architecture-decisions.md` (ADR-024 marcada como supersedida).
- **ADR-026 — Imagens no Cloudinary.** Formaliza como ADR a troca já registrada em 2026-07-05; remove a regra de photo-path do Firebase Storage (não aplicável a URLs Cloudinary), mitigação por preset restrito + pasta por `userId`.
- **Ambiente:** JDK 17 (Temurin) instalado em `~/.jdks` para o emulador do Firestore (havia só Java 8, insuficiente).

### 2026-07-05 — Troca de provedor de armazenamento de imagens: Firebase Storage → Cloudinary

Decisão de infraestrutura durante o desenvolvimento: o upload de imagens passa a usar **Cloudinary** (upload *unsigned* via Upload Preset) em vez de Firebase Storage. Motivação: evitar o setup do Storage e usar um CDN de imagens dedicado. A mudança fica isolada na Infrastructure Layer (`StorageService`), sem afetar `PostService` nem a UI. **Segurança:** o API Secret do Cloudinary nunca é embutido no app (cliente sem backend, ADR-001) — apenas o `cloud_name` e o nome do preset (públicos). Documentos propagados: `tech-stack.md` (Storage → Cloudinary), `services.md` (`StorageService`), `security.md` §5 (Uploads). Removidos `storage.rules` e a seção `storage` de `firebase.json`.

### 2026-07-05 — Auditoria de arquitetura & segurança pré-desenvolvimento

Auditoria externa completa antes do início do desenvolvimento. Resolveu 2 bloqueadores e ~20 ambiguidades entre documentos. **6 novas ADRs** e propagação em cascata.

**ADRs adicionadas:**

| ADR | Decisão | Documentos propagados |
| --- | ------- | --------------------- |
| **ADR-019** | Integridade do match: id determinístico `{postAId}_{postBId}`, `caseOwnerId` derivado (nunca escolhido pelo cliente), `animalId` write-once | `architecture-decisions.md`, `data-model.md`, `security.md`, `services.md` |
| **ADR-020** | `PostStatus` imutável após a criação (corrigir engano = excluir e recriar) | `architecture-decisions.md`, `security.md`, `data-model.md`, `services.md` |
| **ADR-021** | `LOST_ALERT` derivado no cliente no MVP (nunca persistido em `notifications`) | `architecture-decisions.md`, `data-model.md`, `security.md`, `services.md`, `briefing.md` |
| **ADR-022** | Unicidade de `username` via coleção de reserva `usernames/{usernameLowercase}` | `architecture-decisions.md`, `data-model.md`, `security.md`, `services.md` |
| **ADR-023** | Estratégia do Feed "seguindo": chunks de 30 + cursor por chunk + merge no `FeedService` | `architecture-decisions.md`, `services.md`, `performance.md` |
| **ADR-024** | Mapa do MVP com `react-native-maps` (embutido no Expo Go); MapLibre adiado para a Fase 2 (Dev Build) | `architecture-decisions.md`, `tech-stack.md`, `architecture.md`, `design-system.md`, `services.md`, `performance.md` |

**Correções de consistência (sem nova ADR):**

* ADR-003: `lostDetails` criado para `status IN (LOST, FOUND)` (antes dizia só `LOST`, contradizendo `data-model.md`/`services.md`).
* ADR-009: valores de `locationVisibility` normalizados para enum `UPPER_SNAKE_CASE` (`EXACT`/`APPROXIMATE`/`HIDDEN`), alinhando com ADR-007.
* ADR-010: "SNOOZED reaparece como não lida" corrigido — revisitação via query `(caseOwnerId, status)`, pois a rule de `notifications` só permite `read: true`.
* `security.md` §6: rate limit movido para doc dedicado `rateLimits/{userId}` (evita hot document no perfil), mecânica com `getAfter()`.
* `security.md` §7: tabela oficial de limites de tamanho de texto.
* `security.md` §7.1 (nova): privacidade/LGPD — contato público por consentimento, sem localização de usuários, exclusão de conta.
* `security.md` `posts`: validação `createdAt == request.time` (anti-forja de Feed) e URLs de foto restritas ao Storage do autor.
* `data-model.md`: coleção `usernames`, índices `comments (postId, createdAt)` e `savedPosts (userId, createdAt)`, `contactPhone` opcional para `FOUND`.
* `design-system.md`: cores de status com hex/token exatos; mapa completo de ícones de `Species` (13 valores + fallback); `MatchSuggestionCard` alinhado às regras de leitura.
* `coding-standards.md`: `Species` (era `AnimalSpecies`, tipo inexistente).
* `performance.md`: nota sobre Transactions não funcionarem offline (fila é da aplicação).
* `tech-stack.md`: dependências de fonte (Inter) e ícones (Material Symbols Rounded) adicionadas.

### (anterior) — Documentação v2.0/v3.0 base

Estado inicial auditado: `HANDOFF.md`, `architecture.md` v2.0, `data-model.md` v3.0, `security.md` v3.0, `services.md` v2.0, `design-system.md` v2.0, `architecture-decisions.md` v1.0 (ADR-001 a ADR-018), demais docs. `Engineering Blueprint.MD` e `Engineering Specification.md` marcados como arquivados.
