# AniMap — Data Model

**Documento:** `docs/data-model.md`

**Versão:** 3.0

**Status:** Oficial

---

# 1. Objetivo

Este documento define o modelo de dados oficial do AniMap no Cloud Firestore.

A entidade central do sistema é o **Post**. O **Animal** é uma entidade opcional e derivada, criada apenas via o fluxo de confirmação descrito em [architecture-decisions.md](architecture-decisions.md) (ADR-005 e ADR-018).

Todas as decisões de modelagem abaixo implementam os ADRs oficiais — em caso de dúvida sobre o "porquê", consultar [architecture-decisions.md](architecture-decisions.md) antes deste documento.

---

# 2. Visão Geral das Coleções

```
users
  ↓
posts ───────┬──────────────┐
  │          │              │
lostDetails  adoptionDetails│
  ↓                          │
comments, likes, savedPosts  │
follows, notifications       │
                              ▼
                          matchSuggestions
                              ↓
                           animals
                              ↓
                     animals/{id}/events (subcoleção)
```

Coleções oficiais:

* `users`
* `posts`
* `lostDetails` (1:1 com `posts`, apenas quando `status == LOST` ou `FOUND`)
* `adoptionDetails` (1:1 com `posts`, apenas quando `status == ADOPTION`)
* `animals`
* `animals/{animalId}/events` (subcoleção)
* `matchSuggestions`
* `comments`
* `likes`
* `follows`
* `notifications`
* `savedPosts`
* `usernames` (reserva de unicidade — ADR-022)

---

# 3. Enums de Domínio

Por ADR-007, todo vocabulário fechado é um `enum` TypeScript com valores em `UPPER_SNAKE_CASE` — nunca string livre, nunca union type em minúsculo.

```ts
enum Species {
  DOG = "DOG",
  CAT = "CAT",
  BIRD = "BIRD",
  RABBIT = "RABBIT",
  HORSE = "HORSE",
  COW = "COW",
  GOAT = "GOAT",
  SHEEP = "SHEEP",
  PIG = "PIG",
  TURTLE = "TURTLE",
  REPTILE = "REPTILE",
  FISH = "FISH",
  OTHER = "OTHER",
}

enum PostStatus {
  STREET = "STREET",
  LOST = "LOST",
  FOUND = "FOUND",
  ADOPTION = "ADOPTION",
}

enum AnimalStatus {
  STREET = "STREET",
  LOST = "LOST",
  FOUND = "FOUND",
  AVAILABLE_FOR_ADOPTION = "AVAILABLE_FOR_ADOPTION",
  ADOPTED = "ADOPTED",
  IN_FOSTER = "IN_FOSTER",
  OWNED = "OWNED",
  DECEASED = "DECEASED",
}

enum UserRole {
  USER = "USER",
  ONG = "ONG",
  VET_CLINIC = "VET_CLINIC",
  FOSTER = "FOSTER",
}

enum AnimalEventType {
  POST = "POST",                   // sempre automático
  STATUS_CHANGE = "STATUS_CHANGE", // sempre automático
  ONG_UPDATE = "ONG_UPDATE",       // manual, role verificado
  VACCINATION = "VACCINATION",     // manual, role verificado
  ADOPTION = "ADOPTION",           // manual, dono do caso ou role verificado
  FOSTER = "FOSTER",               // manual, dono do caso ou role verificado
}

enum MatchSuggestionStatus {
  PENDING = "PENDING",
  CONFIRMED = "CONFIRMED",
  REJECTED = "REJECTED",
  SNOOZED = "SNOOZED", // "não sei"
}

enum LocationVisibility {
  EXACT = "EXACT",
  APPROXIMATE = "APPROXIMATE",
  HIDDEN = "HIDDEN",
}

enum Size {
  SMALL = "SMALL",
  MEDIUM = "MEDIUM",
  LARGE = "LARGE",
}

enum LikeTargetType {
  POST = "POST",
  COMMENT = "COMMENT",
}

enum NotificationType {
  LIKE = "LIKE",
  COMMENT = "COMMENT",
  FOLLOW = "FOLLOW",
  LOST_ALERT = "LOST_ALERT", // reservado para Fase 2 — NUNCA persistido em `notifications` no MVP (ADR-021); o alerta é derivado localmente no cliente
  ANIMAL_MATCH_SUGGESTION = "ANIMAL_MATCH_SUGGESTION",
}
```

Ver ADR-016 para a distinção obrigatória entre `UserRole.FOSTER` e `AnimalStatus.IN_FOSTER` — nunca confundir os dois.

---

# 4. Coleção `users`

```ts
users/{userId}
{
  id: string;
  displayName: string;
  username: string;
  bio?: string;
  avatarUrl?: string;
  role: UserRole;
  isVerified: boolean;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

---

# 5. Coleção `posts` (entidade central)

```ts
posts/{postId}
{
  id: string;
  authorId: string;

  photos: string[];
  caption: string;

  species: Species;
  nickname: string;            // pertence sempre ao Post — nunca copiado como "nome oficial" do Animal

  status: PostStatus;

  location: GeoPoint;          // ver ADR-009 — já ofuscada quando status é LOST ou FOUND
  geohash: string;             // geofire-common, precisão 9 (ADR-014), calculado sobre `location` acima
  locationVisibility?: LocationVisibility; // só relevante quando status === ADOPTION; default APPROXIMATE

  animalId?: string;           // só existe após confirmação em matchSuggestions (ADR-005/018) — nunca escrito na criação

  likesCount: number;
  commentsCount: number;

  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

Regras:

* `nickname` pertence sempre ao Post.
* `status` é **imutável após a criação** (ADR-020) — correção de engano é excluir e recriar o Post.
* `createdAt` deve ser igual a `request.time` na criação (validado por Security Rule) — impede posts com timestamp forjado "fixados" no topo do Feed.
* `animalId` nunca é definido na criação do Post — é escrito apenas pela transaction de confirmação de match (ADR-005), nunca diretamente pelo cliente fora desse fluxo, e é **write-once**: nunca sobrescrito depois de definido (ADR-019).
* Um Post nunca é apagado ao ser vinculado a um Animal — continua existindo como registro independente.
* Quando `status IN (LOST, FOUND)`: `location` já é a versão ofuscada (deslocamento aleatório estável de 100–300m) — não existe uma "localização exata" reconciliável para esses status no MVP (ADR-009).
* Quando `status == STREET`: `location` é exata.
* Quando `status == ADOPTION` e `locationVisibility == HIDDEN`: os campos `location`/`geohash` não são gravados; a UI exibe apenas bairro/cidade em texto (`LocationBadge`).

---

# 6. Coleção `lostDetails` (ADR-003)

Criada apenas quando `posts/{postId}.status IN (LOST, FOUND)`. Mesmo id do Post.

```ts
lostDetails/{postId}
{
  postId: string;
  breed?: string;
  color?: string;
  size?: Size;
  contactPhone?: string;   // obrigatório na UI quando status == LOST; opcional para FOUND (não forçar quem encontrou a publicar o próprio telefone)
  contactWhatsapp?: string;
  reward?: string;
  lastSeenAt: Timestamp;
}
```

Privacidade: `contactPhone`/`contactWhatsapp` têm leitura pública para usuários autenticados — a UI de criação deve deixar isso explícito ao autor (ver `security.md` §LGPD).

---

# 7. Coleção `adoptionDetails` (ADR-003)

Criada apenas quando `posts/{postId}.status == ADOPTION`. Mesmo id do Post.

```ts
adoptionDetails/{postId}
{
  postId: string;
  neutered: boolean;
  vaccinated: boolean;
  dewormed: boolean;
  estimatedAge?: string;
  size?: Size;
  responsibleUserId: string;   // geralmente igual a posts.authorId; pode ser uma ONG responsável
  requirements?: string[];
}
```

`PostService`/hook correspondente deve buscar `posts/{id}` + `lostDetails/{id}` ou `adoptionDetails/{id}` juntos ao abrir o detalhe de um Post — nunca dois fetches manuais soltos na tela.

---

# 8. Coleção `matchSuggestions` (ADR-005, ADR-010)

```ts
matchSuggestions/{postAId}_{postBId}   // id determinístico (ADR-019); postAId = Post mais antigo do par
{
  id: string;              // `{postAId}_{postBId}`
  postAId: string;         // sempre o Post com createdAt menor
  postBId: string;
  proposedBy: string;      // userId que tocou em "Relacionar"
  caseOwnerId: string;     // DERIVADO, nunca escolhido pelo cliente (ADR-019): animals.caseOwnerId se um dos Posts já tem animalId; senão posts/{postAId}.authorId
  confidence?: number;     // reservado para matching por IA futuro — não usado para decisão automática no MVP
  status: MatchSuggestionStatus;
  createdAt: Timestamp;
  resolvedAt?: Timestamp;
}
```

Regras:

* Id determinístico `{postAId}_{postBId}` (ADR-019) — a existência do documento elimina sugestões duplicadas para o mesmo par sem precisar de query; um par `REJECTED` permanece como registro e bloqueia recriação.
* `caseOwnerId` é derivado por regra fixa (ADR-019) e validado por Security Rule via `get()` — nunca aceito livremente do cliente.
* Só `caseOwnerId` pode transicionar `status` para `CONFIRMED`, `REJECTED` ou `SNOOZED`.
* A transição para `CONFIRMED` é a única escrita que pode, na mesma transaction, criar/atualizar `animals/{animalId}` e setar `animalId` nos dois Posts (ADR-001, ADR-005). `animalId` é write-once em `posts` (ADR-019).
* Propor match entre dois Posts que já pertencem a Animais **diferentes** é rejeitado no MVP (merge de Animais é Fase 2 — ADR-006/019).

---

# 9. Coleção `animals` (entidade opcional/derivada)

```ts
animals/{animalId}
{
  id: string;

  species: Species;
  knownNicknames: string[];     // apelidos vindos dos Posts vinculados — nunca um único "nome"

  linkedPosts: string[];        // ids de posts/{postId} vinculados a este animal

  status: AnimalStatus;         // estado oficial consolidado — ver ADR-008, nunca recalculado automaticamente
  caseOwnerId: string;          // quem tem autoridade para mudar `status` e registrar eventos manuais (ver ADR-008)

  createdAt: Timestamp;         // momento em que o primeiro vínculo foi confirmado
  updatedAt: Timestamp;
}
```

Regras:

* Um documento em `animals` só é criado pela transaction de confirmação de `matchSuggestions` (ADR-005/018) — nunca diretamente por uma tela ou por `PostService`.
* `knownNicknames` é sempre uma lista.
* Nunca armazenar um "nickname principal" no Animal.

---

# 10. Subcoleção `animals/{animalId}/events` (Timeline — ADR-004)

```ts
animals/{animalId}/events/{eventId}
{
  id: string;
  animalId: string;
  type: AnimalEventType;
  postId?: string;      // presente quando type === POST
  actorId?: string;     // presente em eventos manuais (quem registrou)
  description: string;
  occurredAt: Timestamp;
}
```

Regras (ADR-004):

* `POST` e `STATUS_CHANGE`: gerados exclusivamente pelo sistema, via transaction — nunca escrita manual do cliente.
* `ONG_UPDATE`, `VACCINATION`, `ADOPTION`, `FOSTER`: só podem ser criados por usuários com `role IN (ONG, VET_CLINIC, FOSTER)` ou pelo `caseOwnerId` do Animal.
* A Timeline é sempre paginada (ver `performance.md`) — nunca lida por completo de uma vez, e nunca embutida como array no documento `animals/{animalId}` (limite de 1MB do Firestore).

---

# 11. Coleção `comments`

```ts
comments/{commentId}
{
  id: string;
  postId: string;
  authorId: string;
  text: string;
  likesCount: number;
  createdAt: Timestamp;
}
```

---

# 12. Coleção `likes`

```ts
likes/{likeId}
{
  id: string;              // determinístico: `{userId}_{targetType}_{targetId}`
  userId: string;
  targetType: LikeTargetType;
  targetId: string;
  createdAt: Timestamp;
}
```

O id determinístico substitui a necessidade de índice composto para checar duplicidade — a própria escrita falha/idempotente se o documento já existir.

---

# 13. Coleção `follows`

```ts
follows/{followId}
{
  id: string;              // determinístico: `{followerId}_{followingId}`
  followerId: string;
  followingId: string;
  createdAt: Timestamp;
}
```

---

# 14. Coleção `savedPosts`

```ts
savedPosts/{savedPostId}
{
  id: string;              // determinístico: `{userId}_{postId}`
  userId: string;
  postId: string;
  createdAt: Timestamp;
}
```

---

# 15. Coleção `notifications`

```ts
notifications/{notificationId}
{
  id: string;
  recipientId: string;
  type: NotificationType;
  actorId?: string;
  postId?: string;
  commentId?: string;
  animalId?: string;
  matchSuggestionId?: string;  // presente quando type === NotificationType.ANIMAL_MATCH_SUGGESTION
  read: boolean;
  createdAt: Timestamp;
}
```

Criada pelo próprio Service que executa a ação (ex.: `LikeService.like()`), na mesma transaction que grava o `like` e incrementa o contador — nunca por Cloud Function (ADR-001).

## Retenção (política oficial)

`notifications` cresceria indefinidamente sem uma política. No MVP (sem Cloud Functions), a limpeza é **client-side, best-effort**:

* O `NotificationService` expõe `pruneOld()` que apaga as notificações **lidas** (`read == true`) do próprio usuário com `createdAt` anterior a **90 dias**, em lotes.
* Chamado de forma oportunista ao abrir a tela de notificações (não bloqueia a UI; não é garantia forte).
* Notificações **não lidas** nunca são apagadas automaticamente.
* A regra de `delete` de `notifications` deve permitir que o `recipientId` exclua as próprias notificações (além do `update` para marcar `read`).
* Migração para expurgo garantido via Cloud Function/TTL fica para a Fase 2 (ver LOCAL-28/tech-debt).

> **Política de Retenção (MVP):** Para evitar que a coleção cresça indefinidamente, o cliente limitará a leitura das últimas 50 notificações. Rotinas de exclusão em lote (deleção de notificações com mais de 30 dias) serão implementadas via script administrativo ou rotina de manutenção na Fase 2. No MVP, cada usuário pode ter uma função no cliente que limpa suas notificações `read == true` mais antigas que 30 dias durante a ociosidade do app.

---

# 15.1. Coleção `usernames` (ADR-022)

```ts
usernames/{usernameLowercase}
{
  userId: string;
}
```

* Garante unicidade de `username` (o Firestore não tem constraint única).
* Criar/trocar username é uma transaction: cria a reserva nova (falha se já existir), remove a antiga, atualiza `users/{userId}.username`.
* Sempre em lowercase no id; `users.username` preserva o casing de exibição.

---

# 16. GeoHash e Geoqueries (ADR-014)

* Biblioteca oficial: `geofire-common`.
* Precisão: 9 caracteres.
* Todo documento com localização pública (`posts`) armazena `location` (GeoPoint) e `geohash` (string), sempre derivados da mesma coordenada — ver ADR-009 para a política de ofuscação por status.

---

# 17. Índices Obrigatórios

* `posts`: `(authorId, createdAt desc)`.
* `posts`: `(status, geohash)`.
* `posts`: `(animalId, createdAt asc)`.
* `comments`: `(postId, createdAt desc)`.
* `savedPosts`: `(userId, createdAt desc)`.
* `matchSuggestions`: `(caseOwnerId, status)`.
* `notifications`: `(recipientId, createdAt desc)`.
* `follows`: `(followerId, followingId)` e `(followingId, followerId)`.

---

# 18. Regras Gerais de Modelagem

* Nunca duplicar dados de forma que quebre a independência dos Posts.
* Contadores (`likesCount`, `commentsCount`, `followersCount`, `followingCount`, `postsCount`) são desnormalizados propositalmente para performance do Feed, e são mantidos via Firestore Transaction disparada pelo Service correspondente (ADR-001) — nunca calculados no cliente a cada leitura, nunca via Cloud Function no MVP.
* `animalId` em `posts` é sempre opcional (`?`) no tipo TypeScript.
* Toda nova coleção deve ser documentada aqui antes de ser utilizada em código.
* IDs determinísticos (`likes`, `follows`, `savedPosts`) são a estratégia oficial de idempotência/unicidade no MVP, substituindo índices compostos + verificação manual.

---

# 19. Regras para ChatGPT e Claude

* Nunca criar um documento em `animals` fora da transaction de confirmação de `matchSuggestions`.
* Nunca inferir `animalId` de um Post no momento da criação.
* Sempre tratar `nickname` como propriedade do Post.
* Sempre usar os enums definidos na Seção 3 — nunca strings livres para campos de vocabulário fechado.
* Sempre consultar [architecture-decisions.md](architecture-decisions.md) antes de assumir um comportamento não descrito literalmente aqui.
* Sempre consultar [security.md](security.md) antes de expor uma nova coleção ao cliente.
