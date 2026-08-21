# AniMap — Security

**Documento:** `docs/security.md`

**Versão:** 3.0

**Status:** Oficial

---

# 1. Objetivo

Este documento define as regras oficiais de segurança do AniMap: Firestore Security Rules, permissões, uploads, rate limiting e sanitização.

A partir da v3.0, este documento implementa **ADR-001** ([architecture-decisions.md](architecture-decisions.md)): o MVP não usa Cloud Functions. Toda consistência multi-documento (contadores, `animalId`, notificações) é garantida por **Firestore Transactions** disparadas pelos Services no cliente, validadas por Security Rules usando `existsAfter()`/`getAfter()`.

---

# 2. Princípios Gerais

* Toda escrita no Firestore exige usuário autenticado (Firebase Auth).
* Nenhuma tela ou componente acessa o Firestore diretamente — apenas Services, que respeitam as Security Rules como segunda camada de defesa.
* Duas camadas sempre: validação no cliente (Zod) **e** Security Rules no servidor.
* Operações que afetam mais de um documento (curtir, seguir, comentar, confirmar match) são sempre uma **transaction única**, nunca escritas separadas — a Security Rule correspondente valida o conjunto inteiro da transação, não documentos isolados.

---

# 3. Regras por Coleção

## `users`

* Leitura: pública para usuários autenticados.
* Escrita: apenas o próprio usuário (`request.auth.uid == userId`).
* `isVerified` e `role`: imutáveis pelo cliente no MVP (não há painel administrativo — ver ADR-017). Qualquer verificação é feita manualmente no console do Firebase.

## `posts`

* Leitura: pública para usuários autenticados.
* Criação: exige autenticação; `authorId == request.auth.uid`; `animalId` **não pode estar presente** na criação (regra explícita: `!("animalId" in request.resource.data)`); `createdAt == request.time` (impede timestamp forjado que "fixaria" o Post no topo do Feed); `photos.size() <= 5` e toda URL de foto deve apontar para o path do próprio autor no Storage (`posts/{authorId}/...`) — impede hotlink de imagem de terceiros ou conteúdo externo não moderável; na mesma transação, `users/{authorId}.postsCount` é incrementado em `+1`.
* Atualização pelo autor: permitida para `caption`, `nickname`, `photos`, `locationVisibility`. **`status` é imutável após a criação (ADR-020)** — corrigir engano = excluir e recriar.
* Atualização de `animalId`: só permitida quando o campo ainda **não existe** (write-once, ADR-019) e quando a mesma transação também transiciona um `matchSuggestions/{id}` correspondente para `CONFIRMED` (`getAfter()` no documento de `matchSuggestions`) — nunca uma escrita isolada em `posts`.
* Atualização de `likesCount`/`commentsCount`: só permitida quando a variação é exatamente `+1`/`-1` **e** a transação também cria/remove o `like`/`comment` correspondente (`existsAfter()`).
* Exclusão: apenas o autor.
* Nenhum usuário além do autor pode alterar `status` de um Post de terceiros — ver ADR-002 (o encerramento de um caso nunca edita o Post de outra pessoa).

## `lostDetails` / `adoptionDetails`

* Leitura: pública para usuários autenticados.
* Criação/atualização: apenas quando `request.auth.uid == get(/databases/$(database)/documents/posts/$(postId)).data.authorId` (autor do Post correspondente).
* `lostDetails` só pode existir quando `posts/{postId}.status IN (LOST, FOUND)`; `adoptionDetails` só quando `posts/{postId}.status == ADOPTION`.

## `matchSuggestions`

* Id determinístico: `{postAId}_{postBId}`, com `postAId` = Post mais antigo do par (ADR-019) — a existência do documento bloqueia duplicatas sem precisar de query (Security Rules não conseguem consultar por campo).
* Leitura: `proposedBy` e `caseOwnerId` do documento.
* Criação: qualquer usuário autenticado pode propor (`proposedBy == request.auth.uid`), mas `caseOwnerId` é **validado por derivação** via `get()` (ADR-019): deve ser igual a `animals/{animalId}.caseOwnerId` se um dos Posts já tem `animalId`, senão igual a `posts/{postAId}.authorId`. Sugestão com `caseOwnerId` divergente é rejeitada na escrita — isso fecha a brecha de um atacante se declarar dono do caso e auto-confirmar vínculos entre Posts de terceiros.
* Criação é rejeitada quando os dois Posts já pertencem a Animais diferentes (merge é Fase 2 — ADR-019).
* Atualização de `status`: apenas `caseOwnerId`. Transição para `CONFIRMED` só é aceita se, na mesma transação, `animals/{animalId}` for criado/atualizado e ambos os Posts (`postAId`, `postBId`) tiverem `animalId` setado corretamente (ver ADR-005), respeitando o write-once de `animalId` (ADR-019).

## `animals`

* Leitura: pública para usuários autenticados.
* Criação/atualização de `linkedPosts`, `knownNicknames`, `createdAt`: apenas como parte da transação de confirmação de um `matchSuggestions` (ver acima) — nunca uma escrita solta.
* Atualização de `status`: apenas `caseOwnerId` do Animal, ou usuário com `role IN (ONG, VET_CLINIC, FOSTER)` (ver ADR-008). Nunca recalculado a partir do `status` de um Post.

## `animals/{animalId}/events`

* Leitura: pública para usuários autenticados.
* Criação de eventos `POST` e `STATUS_CHANGE`: apenas como parte da transação de origem (confirmação de match / mudança de `Animal.status`) — nunca escrita manual isolada.
* Criação de eventos `ONG_UPDATE`, `VACCINATION`, `ADOPTION`, `FOSTER`: apenas por `caseOwnerId` do Animal ou usuário com `role IN (ONG, VET_CLINIC, FOSTER)`.
* Eventos nunca são editados ou removidos — apenas criados (histórico imutável).

## `comments`

* Leitura: pública para usuários autenticados.
* Criação: exige autenticação; `authorId == request.auth.uid`; deve ocorrer na mesma transação que incrementa `posts.commentsCount` em `+1`.
* Atualização: apenas o autor do comentário, e apenas o campo `text` (contadores e metadados imutáveis).
* Exclusão: autor do comentário ou autor do Post (moderação do próprio conteúdo); decrementa `commentsCount` na mesma transação.

## `likes`

* Id determinístico: `{userId}_{targetType}_{targetId}` (ver `data-model.md` §12) — a própria regra de criação exige que o `id` do documento corresponda a esse formato, eliminando duplicidade sem índice composto.
* Leitura: pública para usuários autenticados.
* Criação: exige autenticação; `userId == request.auth.uid`; mesma transação incrementa o contador correspondente (`posts.likesCount` ou `comments.likesCount`) em `+1`.
* Exclusão: apenas o próprio usuário; decrementa o contador na mesma transação.

## `follows`

* Id determinístico: `{followerId}_{followingId}`.
* Leitura: pública para usuários autenticados.
* Criação: exige autenticação; `followerId == request.auth.uid`; `followerId != followingId`; mesma transação incrementa `followersCount` de `followingId` e `followingCount` de `followerId`.
* Exclusão: apenas o próprio `followerId`; decrementa os mesmos contadores.

## `savedPosts`

* Id determinístico: `{userId}_{postId}`.
* Leitura: apenas o próprio usuário.
* Criação/exclusão: exige autenticação; `userId == request.auth.uid`.

## `notifications`

* Leitura: apenas o próprio `recipientId`.
* Criação: apenas como parte da mesma transação da ação que a origina (like, comment, follow, match suggestion) — nunca uma escrita solta e nunca por Cloud Function (ADR-001). Mecanismo concreto: a regra valida via `existsAfter()` que o documento de origem (o `like`/`comment`/`follow`/`matchSuggestion` correspondente) existe ao final da mesma transação; além disso `actorId == request.auth.uid` (quem pratica a ação) e `recipientId != actorId` (não notificar a si mesmo).
* `type == LOST_ALERT` é **rejeitado** no MVP — o alerta comunitário é derivado localmente no cliente, nunca persistido (ADR-021).
* Atualização: apenas `recipientId`, e apenas para marcar `read: true`.

## `usernames` (ADR-022)

* Leitura: pública para usuários autenticados (necessária para checar disponibilidade).
* Criação: exige autenticação; o documento **não pode existir previamente**; `userId == request.auth.uid`.
* Exclusão: apenas o dono da reserva (`resource.data.userId == request.auth.uid`), na mesma transação que cria a reserva nova ao trocar de username.
* Nunca atualizado — apenas criado/excluído.

---

# 4. Localização e Privacidade (ADR-009)

* A ofuscação de localização para Posts com `status IN (LOST, FOUND)` acontece **no cliente, antes do envio** — o Firestore nunca recebe a coordenada exata para esses status no MVP.
* Para `status == ADOPTION` com `locationVisibility == HIDDEN`, os campos `location`/`geohash` simplesmente não devem estar presentes no documento — a Security Rule de criação deve rejeitar a escrita desses campos quando `locationVisibility == HIDDEN`.
* Não existe, no MVP, um documento de "localização exata" com leitura restrita — essa é uma limitação consciente (ver ADR-009), não uma falha a ser corrigida silenciosamente por uma IA.

---

# 5. Uploads (Cloudinary — upload unsigned)

* Upload via **Cloudinary**, *unsigned*, com **Upload Preset** — o **API Secret NUNCA vai para o app** (seria exposto no bundle de um cliente sem backend, ADR-001). Restrições de tipo/tamanho são configuradas no próprio preset do Cloudinary.
* Fotos de Posts: limite de 5MB por arquivo, até 5 fotos por Post; após compressão no cliente (`expo-image-manipulator`, JPEG 1080px) — ver `performance.md`.
* Apenas imagens (`image/jpeg`, `image/png`, `image/webp`); o preset deve restringir formatos/tamanho e, idealmente, moderação.
* Organização por pasta com o `uid` do autor (`animap/posts/{userId}/{postId}/...`) para rastreabilidade.
* Trade-off consciente: sem assinatura server-side (não há backend no MVP), o preset unsigned permite upload por qualquer portador da config pública — mitigado por limites/moderação no preset e revisável na Fase 2 com assinatura via função server-side.

---

# 6. Rate Limiting (ADR-013)

| Ação | Limite |
| ---- | ------ |
| Criação de Posts | 10 por hora, por usuário |
| Comentários | 30 por hora, por usuário |
| Curtidas | 60 por minuto, por usuário |
| Follows (seguir) | 100 por dia, por usuário |

Mecanismo oficial (não deixar a critério da implementação):

* Documento dedicado `rateLimits/{userId}` — **nunca** no próprio `users/{userId}`, para não criar contenção/hot document no documento de perfil (curtidas a 60/min significam ~1 escrita/segundo sustentada, o limite prático de um documento Firestore).
* Estrutura: um campo de janela por ação (`posts: { windowStart, count }`, `comments: {...}`, `likes: {...}`, `follows: {...}`).
* Toda ação limitada atualiza sua janela **na mesma transação** da ação; a Security Rule da ação valida via `getAfter(rateLimits/{userId})` que a janela foi atualizada e que `count` não excede o limite (reiniciando quando `request.time - windowStart` ultrapassa a janela).
* Segunda camada: verificação no Service antes do envio (feedback imediato ao usuário sem gastar uma escrita rejeitada).

Sem Cloud Functions no MVP (ADR-001), a aplicação estrita de rate limit tem menor garantia do que teria com um backend dedicado — este é um trade-off aceito, a ser revisado na Fase 2.

---

# 7. Sanitização

* Todo texto livre (`caption`, comentários, bio) é sanitizado antes de ser salvo: remoção de scripts, normalização de espaços, limite de caracteres.
* Limites oficiais de tamanho (validados por Zod no cliente **e** por `size()` nas Security Rules — nunca inventar outros valores):

| Campo | Limite |
| ----- | ------ |
| `posts.caption` | 2.200 caracteres |
| `comments.text` | 500 caracteres |
| `users.bio` | 160 caracteres |
| `users.displayName` | 50 caracteres |
| `users.username` | 30 caracteres (`a-z0-9._`, lowercase na reserva — ADR-022) |
| `posts.nickname` | 30 caracteres |
| `lostDetails.reward` / `breed` / `color` | 100 caracteres |
| `adoptionDetails.requirements[]` | máx. 10 itens de 200 caracteres |

* Validação sempre em duas camadas: Zod no cliente, Security Rules (tamanho/tipo de campo) no servidor.
* Nunca confiar em conteúdo vindo do cliente como seguro para renderização direta sem tratamento.

---

# 7.1. Privacidade e LGPD

* **Dados de contato públicos por escolha:** `lostDetails.contactPhone`/`contactWhatsapp` têm leitura pública para autenticados. A UI de criação deve informar explicitamente que o telefone ficará visível a qualquer usuário do app (consentimento informado). Para Posts `FOUND`, o telefone é opcional — quem encontrou um animal não é obrigado a publicar o próprio número.
* **Localização de usuários nunca é armazenada** — apenas a localização (já ofuscada quando aplicável, ADR-009) de cada Post. O alerta comunitário é derivado localmente no dispositivo (ADR-021) justamente para não exigir registro de posição dos usuários.
* **Exclusão de conta (direito do titular):** o MVP deve oferecer a ação "Excluir minha conta", que: exclui `users/{uid}`, a reserva em `usernames`, e os Posts do usuário (com seus `lostDetails`/`adoptionDetails`) em lotes no cliente. Comentários/likes/notifications remanescentes (limpeza completa exige varredura) são anonimizados na exibição ("usuário removido") e removidos definitivamente em rotina manual/Fase 2 — limitação do MVP sem Cloud Functions, documentada e aceita, desde que o app pare de exibir os dados pessoais imediatamente.
* Política de privacidade e termos de uso são pré-requisito de lançamento público (mesmo em beta).
* **Retenção de Dados:** Para dados de log como `notifications`, no MVP, o cliente excluirá notificações lidas mais antigas que 30 dias para evitar acúmulo. Rotinas administrativas completas de retenção serão endereçadas na Fase 2.

---

# 8. Regras Gerais de Permissão

| Ação | Quem pode |
| ---- | --------- |
| Criar Post | Qualquer usuário autenticado |
| Editar Post (exceto `animalId`) | Apenas o autor |
| Editar `status` de Post de terceiros | Ninguém, nunca (ADR-002) |
| Curtir/Comentar | Qualquer usuário autenticado |
| Seguir/Deixar de seguir | Qualquer usuário autenticado, exceto a si mesmo |
| Propor match (`matchSuggestions`) | Qualquer usuário autenticado |
| Confirmar/rejeitar match | Apenas `caseOwnerId` da sugestão |
| Ler notificações | Apenas o destinatário |
| Criar/atualizar `animals` (vínculo) | Apenas via transação de confirmação de match |
| Atualizar `Animal.status` | `caseOwnerId`, ou `role IN (ONG, VET_CLINIC, FOSTER)` |
| Criar evento manual na Timeline | `caseOwnerId`, ou `role IN (ONG, VET_CLINIC, FOSTER)` |
| Verificar perfil (ONG, clínica) | Fora do escopo do MVP — manual (ADR-017) |

---

# 9. Regras para ChatGPT e Claude

* Nunca gerar Security Rules que permitam ao cliente escrever `animals` ou campos de contador fora de uma transação validada por `existsAfter()`/`getAfter()`.
* Sempre validar autenticação (`request.auth != null`) em qualquer regra de escrita.
* Sempre validar que o autor da ação corresponde a `request.auth.uid`.
* Nunca remover a camada de validação client-side (Zod) assumindo que as Security Rules bastam.
* Nunca propor Cloud Functions como solução para o MVP sem antes revisitar ADR-001 com o usuário.
* Ao adicionar uma nova coleção, atualizar `data-model.md` e este documento juntos, na mesma alteração.
