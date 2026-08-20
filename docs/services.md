# AniMap — Services

**Documento:** `docs/services.md`

**Versão:** 2.0

**Status:** Oficial

---

# 1. Objetivo

Este documento define todos os Services oficiais do AniMap.

Toda comunicação com Firebase (Firestore, Storage, Auth) deve ocorrer exclusivamente através de um Service. É proibido acessar Firebase diretamente em telas, componentes ou hooks de UI.

Fluxo obrigatório:

```
Tela → Hook → Service → Firebase → Service → Hook → Tela
```

Por ADR-001 ([architecture-decisions.md](architecture-decisions.md)), o MVP não usa Cloud Functions: sempre que uma operação afeta mais de um documento (contador, notificação, vínculo de Animal), o próprio Service executa uma **Firestore Transaction** contendo todas as escritas envolvidas.

---

# 2. Services Sociais (Feed e Publicações)

| Service | Responsabilidade |
| ------- | ----------------- |
| `PostService` | CRUD de Posts. Ao criar um Post com `status IN (LOST, FOUND)`, aplica a ofuscação de localização (ADR-009) antes de salvar, e cria o `lostDetails` correspondente na mesma transação; com `status == ADOPTION`, cria o `adoptionDetails`. A criação também incrementa `users/{authorId}.postsCount` na mesma transação. `status` é imutável após a criação (ADR-020). A exclusão de um Post remove, na mesma transação, o `lostDetails`/`adoptionDetails` correspondente e decrementa `postsCount`; comentários/likes/notificações remanescentes ficam órfãos por decisão consciente (sem Cloud Functions para cascata) e **toda UI que referencia um Post deve tolerar Post inexistente** (item some da lista, sem crash). Ao buscar o detalhe de um Post, retorna `posts/{id}` já combinado com `lostDetails`/`adoptionDetails` quando aplicável — a UI nunca faz esse join manualmente. |
| `FeedService` | Monta o Feed do usuário conforme ADR-023: divide os seguidos em chunks de até 30 `authorIds` (limite do `in` do Firestore), roda queries paralelas ordenadas por `createdAt desc`, faz merge no cliente mantendo um cursor por chunk; sugestões geográficas vêm de query separada por `(status, geohash)` e são intercaladas em posições fixas. A complexidade de chunks/cursores é interna ao Service — Hooks recebem uma página simples. |
| `FollowService` | Segue/deixa de seguir via transaction única que grava `follows/{followerId}_{followingId}` e ajusta `followersCount`/`followingCount` dos dois usuários. |
| `LikeService` | Curtir/descurtir via transaction única que grava/remove `likes/{userId}_{targetType}_{targetId}`, ajusta o contador do alvo (Post ou comentário) e cria a `notification` correspondente. |
| `CommentService` | Cria/edita/exclui/lista comentários de um Post; criação e exclusão ajustam `posts.commentsCount` na mesma transação. |
| `SavedPostService` | Salva/remove um Post da lista de salvos (`savedPosts/{userId}_{postId}`), lista salvos. |
| `NotificationService` | Lista e marca notificações como lidas. Notificações são **criadas pelos próprios Services de origem** (`LikeService`, `CommentService`, `FollowService`, `AnimalMatchingService`) na mesma transação da ação — `NotificationService` nunca cria notificação por conta própria fora desse fluxo. O alerta comunitário de perdidos (`LOST_ALERT`) **não é documento de notificação no MVP** (ADR-021): é derivado localmente por geoquery ao abrir o app e exibido como seção do Feed + notificação local (`expo-notifications`). |

---

# 3. Services de Animal

| Service | Responsabilidade |
| ------- | ----------------- |
| `AnimalMatchingService` | Implementa o fluxo de ADR-005/ADR-018/ADR-019: avalia proximidade geográfica (via `geohash`, `geofire-common`) e espécie entre Posts para sugerir candidatos; expõe `proposeMatch(postAId, postBId)` e `resolveMatch(matchSuggestionId, decision)` (chamado apenas pelo `caseOwnerId`). `proposeMatch` ordena o par por `createdAt` (postA = mais antigo), monta o id determinístico `{postAId}_{postBId}` e **deriva** `caseOwnerId` (ADR-019) — nunca o aceita como parâmetro; rejeita pares em que os dois Posts já pertencem a Animais diferentes. A transição para `CONFIRMED` executa, em uma única transaction: criar/atualizar `animals/{animalId}`, setar `animalId` (write-once) nos Posts que ainda não o possuem, e criar o evento `POST` na Timeline. Nunca vincula automaticamente sem essa confirmação explícita. |
| `AnimalService` | CRUD de leitura do Animal consolidado; atualização de `status` (restrita a `caseOwnerId` ou `role` verificado, ver ADR-008) — nunca recalcula `status` a partir do Post mais recente. |
| `AnimalTimelineService` | Lista/pagina a subcoleção `animals/{animalId}/events`. Expõe `addManualEvent()` para tipos `ONG_UPDATE`, `VACCINATION`, `ADOPTION`, `FOSTER`, restrito a `caseOwnerId` ou `role` verificado. Os tipos `POST` e `STATUS_CHANGE` são criados internamente por `AnimalMatchingService`/`AnimalService`, nunca por chamada direta de UI. |
| `UnlinkService` | **Fora do escopo do MVP** (ADR-006). Documentado para Fase 2: permitirá solicitar desvinculação de um Post de um Animal, mediante aprovação de moderador. Não implementar antes da Fase 2. |

---

# 4. Services de Perdidos e Adoção

| Service | Responsabilidade |
| ------- | ----------------- |
| `LostService` | Cria e gerencia Posts com `status IN (LOST, FOUND)` e seus `lostDetails`. **Não possui lógica própria de matching** (ver ADR-002) — qualquer sugestão de correspondência entre um Post `FOUND` e um alerta `LOST` passa exclusivamente pelo `AnimalMatchingService`. |
| `AdoptionService` | Gerencia Posts com `status == ADOPTION` e seus `adoptionDetails`. |

---

# 5. Services de Infraestrutura

| Service | Responsabilidade |
| ------- | ----------------- |
| `AuthService` | Login, cadastro, sessão, logout. No cadastro, reserva o `username` via transaction na coleção `usernames` (ADR-022). |
| `MapService` | Geoqueries para o mapa: busca de Posts por bounding box usando `geohash` (`geofire-common`), limitada à área visível (ver `performance.md`). Renderização via `react-native-maps` + tiles OSM no MVP (ADR-024) — MapLibre apenas na Fase 2 (Dev Build). |
| `StorageService` | Upload de imagens no **Cloudinary** (upload *unsigned* via Upload Preset — nenhum API Secret no app), incluindo compressão (`expo-image-manipulator`) antes do envio. Interface isolada na Infrastructure Layer: trocar o provedor não afeta `PostService`/UI. |
| `UserService` | CRUD de perfil de usuário. Troca de `username` sempre via transaction de reserva em `usernames` (ADR-022). Implementa a exclusão de conta (ver `security.md` §7.1). |
| `SearchService` | MVP (ADR-011): busca simples via Firestore — `username` (prefixo), `species` e `status` (igualdade). Interface do Service já preparada para, na Fase 2, trocar a implementação por Typesense sem alterar a assinatura consumida pelos Hooks. |

---

# 6. Regras Gerais dos Services

* Todo Service deve tratar erros — nunca `catch {}` vazio.
* Todo Service deve ser tipado (nunca `any`), usando os enums de `data-model.md` (ADR-007).
* Um Service nunca deve conter lógica de apresentação.
* Operações que afetam mais de um documento são sempre uma única Firestore Transaction dentro do próprio Service — nunca múltiplas escritas soltas em sequência torcendo para que todas aconteçam.
* Um Service pode chamar outro Service, mas nunca deve conter regra de negócio que pertença a outro domínio (ex.: `LostService` nunca decide matching — isso é sempre `AnimalMatchingService`).
* Nomenclatura obrigatória: todo Service termina com o sufixo `Service`.

---

# 7. Regra Crítica — Independência dos Posts

Nenhum Service pode, por conta própria, agrupar Posts como se fossem o mesmo Animal.

A única porta de entrada para esse agrupamento é `AnimalMatchingService.resolveMatch()`, chamado exclusivamente pelo `caseOwnerId` de um `matchSuggestions` pendente — nunca um efeito colateral automático de `PostService`, `FeedService` ou `LostService`.

---

# 8. Regras para ChatGPT e Claude

* Nunca acessar Firestore diretamente fora de um Service.
* Sempre reutilizar um Service existente antes de criar um novo.
* Ao adicionar uma nova funcionalidade social, verificar primeiro se ela pertence a um Service já listado aqui.
* Sempre implementar operações multi-documento como uma única Transaction dentro do Service, nunca como Cloud Function (ADR-001).
* Atualizar esta tabela sempre que um novo Service for criado.
