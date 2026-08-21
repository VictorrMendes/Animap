# AniMap — Architecture Decision Records (ADR)

**Documento:** `docs/architecture-decisions.md`

**Versão:** 1.0

**Status:** Oficial — Leitura Obrigatória

---

# 1. Objetivo

Este documento registra as decisões arquiteturais do AniMap que resolvem ambiguidades identificadas entre os demais documentos.

Cada decisão é numerada (`ADR-XXX`), possui contexto, alternativas consideradas, decisão tomada, justificativa e consequências.

**Nota de nomenclatura:** por consistência com os demais arquivos de `docs/` (que não usam prefixo numérico), este documento se chama `architecture-decisions.md`. O prefixo `ADR-XXX` identifica a decisão, não o arquivo.

Sempre que uma decisão aqui registrada exigir mudança em outro documento, essa mudança já foi propagada — este ADR não é uma camada extra de burocracia, é a fonte da regra; os demais documentos (`data-model.md`, `security.md`, `services.md` etc.) implementam o que está decidido aqui.

Em caso de dúvida sobre "por que o sistema funciona assim", a resposta está aqui antes de qualquer outro documento.

---

# 2. Como ler uma ADR

| Campo | Significado |
| ----- | ----------- |
| Status | Aceito / Supersedida / Fora do escopo do MVP |
| Contexto | O problema ou ambiguidade que motivou a decisão |
| Alternativas consideradas | O que foi cogitado e descartado |
| Decisão | O que foi decidido |
| Justificativa | Por que essa alternativa venceu |
| Consequências | Trade-offs aceitos conscientemente |
| Documentos impactados | Onde a decisão foi propagada |

---

# ADR-001 — Não utilizar Cloud Functions no MVP

**Status:** Aceito

**Contexto**

`security.md` e `data-model.md` (v2.0) exigiam Cloud Functions para escrever `animalId`, contadores desnormalizados (`likesCount`, `followersCount`...) e `notifications`, mas nenhuma dependência de Cloud Functions existia em `tech-stack.md`, nem havia camada de backend no diagrama de `architecture.md`.

**Alternativas consideradas**

1. Adotar Cloud Functions (Blaze Plan) desde o MVP.
2. Mover toda a lógica de consistência para o cliente, usando Firestore Transactions/Batched Writes + Security Rules como única linha de defesa.

**Decisão**

O MVP **não usa Cloud Functions**. Toda operação que precisa de atomicidade (curtir, seguir, comentar, confirmar match) é feita via **Firestore Transaction** disparada pelo Service correspondente no cliente (`LikeService`, `FollowService`, `CommentService`, `AnimalMatchingService`), escrevendo o documento principal e o(s) documento(s) derivado(s) (contador, notificação) na mesma transação.

As Security Rules validam a consistência dessas escritas usando `existsAfter()` / `getAfter()` para garantir que:

* um contador só varia em `+1`/`-1` por transação;
* uma `notification` só é criada acompanhada do documento de origem (like/comment/follow) que a justifica;
* `animalId` em `posts` só é escrito quando acompanhado de uma atualização válida em `matchSuggestions` (ver ADR-005).

```text
MVP
React Native → Firestore Transaction → Security Rules
```

**Justificativa**

Custo zero, sem deploy separado, sem Blaze Plan, compatível com o perfil solo developer + Expo Go. Transactions do Firestore já garantem atomicidade multi-documento no cliente.

**Consequências (trade-off aceito)**

* Regras de segurança ficam mais complexas de escrever (usam `existsAfter`/`getAfter`) do que se a lógica estivesse isolada em uma Function confiável.
* Alguma superfície de abuso client-side existe (ex.: um cliente malicioso tecnicamente controla o payload da transação) — mitigada por Security Rules estritas e rate limiting (ADR-013), nunca por "confiança" no cliente.
* Moderação, matching automático por IA, agregações pesadas e notificações mais sofisticadas ficam para uma Fase 2/3 com Cloud Functions — quando o custo/complexidade se justificar.

**Documentos impactados:** `tech-stack.md`, `security.md`, `services.md`, `data-model.md`, `architecture.md`.

---

# ADR-002 — Fechamento de caso de "perdido" nunca edita o Post de outro autor

**Status:** Aceito

**Contexto**

`security.md` proíbe qualquer edição de Post por quem não é o autor. Mas o caso de uso central do produto — alguém diferente do tutor encontra o animal — exigiria, na leitura ingênua da regra, que um terceiro editasse o status do Post original.

**Alternativas consideradas**

1. Permitir que qualquer usuário edite o `status` de um Post de terceiros mediante verificação (ex.: só o "encontrador" pode mudar para `found`).
2. Manter Posts sempre imutáveis por terceiros; o encontro é registrado como um **novo Post**, relacionado ao alerta original via sugestão de match, com confirmação do dono do caso.

**Decisão**

Um Post **nunca** é editado por quem não é o autor — regra mantida sem exceção.

O fluxo oficial de encerramento de um caso de animal perdido é:

```text
Victor publica Post (status: LOST) — "Perdi meu cachorro"
        ↓
Maria publica um novo Post (status: FOUND) — "Encontrei um cachorro"
        ↓
AnimalMatchingService sugere: "Pode ser o mesmo animal do alerta do Victor"
        ↓
Maria toca em "Relacionar" (cria um matchSuggestions/{id})
        ↓
Victor recebe notificação (type: "animal_match_suggestion")
        ↓
Victor confirma ("Sim, é o meu animal")
        ↓
Sistema vincula os dois Posts ao mesmo Animal e encerra o alerta
```

Esse é exatamente o mesmo mecanismo do `AnimalMatchingService` (ADR-005) — **não existe uma lógica de matching separada dentro do `LostService`**. `LostService` apenas cria/gerencia Posts com status `LOST`/`FOUND`; quem decide e executa o vínculo é sempre o `AnimalMatchingService`.

**Justificativa**

Preserva a garantia "Post pertence sempre ao autor" sem exceção, evita vandalismo/edição indevida, mantém histórico íntegro (o Post de Maria continua existindo como registro dela) e reaproveita uma única infraestrutura de matching em vez de duas.

**Consequências**

* O "encerramento do caso" é sempre uma consequência do vínculo confirmado — nunca uma ação direta de mudar `status` de um Post alheio.
* Isso implica que `AnimalStatus` (o estado consolidado, ver ADR-008) é quem realmente representa "caso encerrado", não o `PostStatus` do post original de Victor, que continua registrado como `LOST` para sempre (fidelidade histórica).

**Documentos impactados:** `security.md`, `services.md`, `briefing.md`, `data-model.md`.

---

# ADR-003 — Schema híbrido: Post genérico + detalhes específicos por status

**Status:** Aceito

**Contexto**

`briefing.md` promete campos específicos de Lost (raça, cor, porte, telefone, WhatsApp, recompensa) e Adoption (castrado, vacinado, vermifugado, requisitos) que nunca existiram no schema genérico de `Post` em `data-model.md`.

**Alternativas consideradas**

1. Adicionar todos os campos (Lost + Adoption) diretamente em `posts`, a maioria ficando vazia na maior parte do tempo.
2. Criar coleções de detalhe separadas, uma por status especializado, com o mesmo id do Post (relação 1:1).

**Decisão**

`posts` mantém apenas os campos comuns a qualquer publicação (ver `data-model.md` §4).

Dois novos documentos de detalhe, com o **mesmo id do Post**, são criados apenas quando aplicável:

```text
lostDetails/{postId}      — criado somente quando posts/{postId}.status IN (LOST, FOUND)
adoptionDetails/{postId}  — criado somente quando posts/{postId}.status == ADOPTION
```

**Justificativa**

Mantém o `Post` enxuto e genérico (a entidade central do Feed/Mapa não precisa saber de "recompensa" ou "vermifugado"); permite evoluir os campos de cada status sem inchar o documento principal; leitura do Feed continua leve porque não carrega campos de detalhe não utilizados na listagem.

**Consequências**

* Toda tela que precisa dos detalhes completos (tela de detalhe do Post) precisa buscar dois documentos (`posts/{id}` + `lostDetails/{id}` ou `adoptionDetails/{id}`), nunca um só — o `PostService`/hook correspondente deve encapsular essa junção para a UI não fazer dois `fetch` manuais.
* ~~Se um Post muda de status, o documento de detalhe antigo não é apagado automaticamente — pendente.~~ **Resolvido por ADR-020:** `posts.status` é imutável após a criação, portanto um Post nunca troca de tipo de detalhe e não existe cenário de detalhe órfão por mudança de status.

**Documentos impactados:** `data-model.md`, `security.md`, `services.md`, `folder-structure.md`.

---

# ADR-004 — Timeline do Animal é uma sequência de Eventos, não apenas de Posts

**Status:** Aceito

**Contexto**

`architecture.md` (v2.0) afirmava que a Timeline "nunca é editada manualmente, é sempre derivada dos Posts", mas `data-model.md` já definia tipos de evento (`ong_update`, `status_change`) que não vêm de Posts — uma contradição direta.

**Alternativas consideradas**

1. Forçar a Timeline a conter apenas eventos derivados de Posts (removendo `ong_update`/`status_change`).
2. Assumir que a Timeline é uma sequência de `AnimalEvent`, onde Posts são apenas um dos tipos possíveis de evento, e formalizar quem pode criar cada tipo.

**Decisão**

A Timeline é composta por `AnimalEvent`, com os seguintes tipos oficiais:

```text
POST            — gerado automaticamente quando um Post é vinculado ao Animal (nunca manual)
STATUS_CHANGE   — gerado automaticamente quando AnimalStatus muda (nunca manual, ver ADR-008)
ONG_UPDATE      — criado manualmente por um usuário verificado (ONG, clínica, lar temporário)
VACCINATION     — criado manualmente por um usuário verificado
ADOPTION        — criado manualmente pelo tutor do caso ou usuário verificado
FOSTER          — criado manualmente pelo tutor do caso ou usuário verificado
```

`POST` e `STATUS_CHANGE` são sempre gerados pelo sistema (via transaction, nunca por escrita manual do cliente). Os demais tipos só podem ser criados por quem tem `role` verificado (`ONG`, `VET_CLINIC`, `FOSTER`) ou pelo autor/"dono do caso" do Animal.

Estruturalmente, os eventos vivem em subcoleção — nunca em um array embutido no documento do Animal:

```text
animals/{animalId}/events/{eventId}
```

**Justificativa**

Resolve a contradição sem descartar um caso de uso real (ONGs precisam registrar vacinação/adoção mesmo sem um novo Post). Subcoleção em vez de array evita o limite de 1MB por documento do Firestore e é compatível com a regra de "carregar eventos sob demanda" já definida em `performance.md`.

**Consequências**

* `AnimalTimelineService` precisa paginar a subcoleção `events`, nunca ler o Animal inteiro com a timeline embutida.
* Toda IA que for gerar um evento manual deve validar o `role` do usuário antes de permitir a escrita — reforçado via Security Rules.

**Documentos impactados:** `data-model.md`, `security.md`, `services.md`, `performance.md`.

---

# ADR-005 — Matching de Animal é sempre sugestão, nunca vínculo automático

**Status:** Aceito

**Contexto**

Os critérios de matching (proximidade, características, IA, "confirmação da comunidade") nunca definiam como se combinam nem quem tem autoridade final — ambiguidade que permitiria a uma IA implementar um vínculo automático silencioso.

**Alternativas consideradas**

1. Vínculo automático quando a confiança do algoritmo ultrapassa um limiar.
2. Vínculo por votação livre da comunidade.
3. Vínculo apenas por confirmação explícita de uma pessoa com autoridade sobre o caso (o "dono do caso").

**Decisão**

O fluxo oficial é sempre:

```text
IA/heurística sugere → dono do caso confirma → sistema vincula
```

Nunca existe vínculo automático sem confirmação humana explícita.

Mecanismo:

1. `AnimalMatchingService` avalia dois Posts (proximidade geográfica via geohash, espécie igual, e — quando disponível no futuro — reconhecimento por IA) e, se plausível, cria um documento em `matchSuggestions` com status `PENDING`.
2. Qualquer usuário pode **propor** o relacionamento (tocar em "Relacionar" em um Post que parece compatível), tornando-se `proposedBy`.
3. O **dono do caso** (`caseOwnerId` — o autor do Post original, geralmente o alerta de `LOST`) é quem recebe a notificação e tem autoridade para confirmar (`CONFIRMED`), rejeitar (`REJECTED`) ou adiar a decisão (`SNOOZED`, equivalente a "não sei").
4. Somente a transição para `CONFIRMED` (executada pelo `caseOwnerId`) dispara a transaction que cria/atualiza `animals/{animalId}`, define `animalId` nos dois Posts e gera o evento `POST` na Timeline.

No MVP, não existe "confirmação da comunidade" como votação aberta — a decisão é sempre do dono do caso, para evitar que terceiros vinculem publicações de outra pessoa sem consentimento.

**Justificativa**

Simplicidade, privacidade (ninguém força um vínculo em nome de outro usuário) e alinhamento direto com o exemplo de produto Victor/Maria (ADR-002).

**Consequências**

* Reconhecimento por IA real (visão computacional) é reservado para Fase 2/3 — no MVP, `confidence` no `matchSuggestions` é um campo opcional, não utilizado para decisão automática.
* Um match que o dono do caso nunca responde fica `PENDING` indefinidamente no MVP — sem SLA ou expiração automática (decisão consciente, não lacuna).

**Documentos impactados:** `data-model.md`, `security.md`, `services.md`, `design-system.md`, `ai-rules.md`.

---

# ADR-006 — Desvincular Posts de um Animal é uma decisão de Fase 2, mas documentada

**Status:** Fora do escopo do MVP (documentado)

**Contexto**

Não existia nenhum mecanismo para desfazer um vínculo incorreto entre Post e Animal.

**Alternativas consideradas**

1. Implementar desvinculação já no MVP, com aprovação de qualquer usuário.
2. Documentar o fluxo, mas adiar a implementação, deixando claro que é uma ausência consciente, não um esquecimento.

**Decisão**

Fluxo previsto para Fase 2:

```text
Usuário solicita desvinculação → Moderador avalia → Aprova → Posts voltam a ser independentes
```

No MVP, um vínculo confirmado (ADR-005) é permanente. Não há tela, Service ou Security Rule para desfazer.

**Justificativa**

Evita gastar esforço de moderação (que não existe no MVP — não há painel administrativo, ver ADR-017) em uma funcionalidade de baixa frequência de uso esperada no lançamento.

**Consequências**

* Um erro de matching confirmado pelo dono do caso é irreversível até a Fase 2. Isso é aceitável porque a confirmação já exige ação humana explícita (ADR-005), reduzindo a chance de erro grosseiro.

**Documentos impactados:** `services.md`, `security.md` (nota de escopo futuro).

---

# ADR-007 — Vocabulário fechado via enum (Species e demais domínios)

**Status:** Aceito

**Contexto**

`species` estava tipado como `string` livre em `data-model.md`, enquanto `design-system.md` assume um conjunto fechado de ícones e `coding-standards.md` proíbe strings mágicas — uma contradição de tipagem.

**Alternativas consideradas**

1. Manter `species` como string livre com validação apenas no cliente.
2. Fechar em enum, com um valor de fallback para o que não se encaixa.

**Decisão**

`Species` passa a ser um enum fechado:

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
```

`OTHER` cobre qualquer espécie fora da lista, evitando bloquear publicações legítimas.

Esta decisão estabelece a **convenção geral de enums do projeto**: todo vocabulário fechado de domínio (`Species`, `PostStatus`, `AnimalStatus`, `UserRole`, `AnimalEventType`, `MatchSuggestionStatus`) é um TypeScript `enum` com valores em `UPPER_SNAKE_CASE`, nunca union types de string em minúsculo e nunca string livre.

**Justificativa**

Elimina strings mágicas, dá ao Design System uma lista fechada para mapear ícones, e uniformiza a convenção de nomenclatura de domínio em todo o código.

**Consequências**

* Qualquer enum definido anteriormente com strings minúsculas (`"street" | "lost"...`) precisa ser migrado para o padrão `UPPER_SNAKE_CASE`. Isso está refletido em `data-model.md` e `coding-standards.md` a partir desta versão.

**Documentos impactados:** `data-model.md`, `coding-standards.md`, `design-system.md`.

---

# ADR-008 — Post.status e Animal.status são independentes; Animal.status nunca muda automaticamente

**Status:** Aceito

**Contexto**

Não estava definido se `AnimalStatus` era recalculado automaticamente a partir do último Post vinculado, ou administrado separadamente — uma ambiguidade que afeta diretamente quem "fecha" um caso.

**Alternativas consideradas**

1. `AnimalStatus` sempre igual ao `status` do Post mais recente vinculado.
2. `AnimalStatus` como campo independente, alterado apenas por uma ação humana autorizada.

**Decisão**

`Post.status` representa uma **observação pontual** feita por quem publicou (ex.: "vi este animal perdido"). `Animal.status` representa o **estado oficial consolidado** do caso (ex.: "em processo de adoção").

`Animal.status` só pode ser alterado por:

* o tutor/dono do caso (`caseOwnerId` do Animal);
* um usuário com `role` verificado (`ONG`, `VET_CLINIC`, `FOSTER`);
* um moderador (quando existir, Fase 2/3 — ver ADR-017).

Nunca é recalculado automaticamente a partir do status do Post mais recente. Toda mudança gera um evento `STATUS_CHANGE` na Timeline (ADR-004).

**Justificativa**

Um Post individual reflete a percepção de quem publicou, que pode estar desatualizada ou equivocada; o status oficial do Animal precisa de uma fonte de autoridade clara para não oscilar a cada nova publicação da comunidade.

**Consequências**

* É possível (e esperado) que existam Posts com `status: LOST` associados a um Animal cujo `status` já é `ADOPTED` — isso é fidelidade histórica, não inconsistência de dados.

**Documentos impactados:** `data-model.md`, `security.md`, `services.md`.

---

# ADR-009 — Política de precisão de localização por status

**Status:** Aceito

**Contexto**

Nenhum documento definia se a localização exibida publicamente é exata, o que pode expor o endereço aproximado do tutor de um animal perdido ou o local de um lar temporário.

**Alternativas consideradas**

1. Sempre exibir localização exata.
2. Ofuscar localização com um deslocamento aleatório estável, aplicado antes mesmo do armazenamento, e variar a política por status.

**Decisão**

Sem depender de Cloud Functions (ADR-001) ou de documentos com leitura restrita por campo (o Firestore não suporta isso nativamente), a ofuscação acontece **no momento da criação do Post, no cliente**, antes de qualquer escrita:

| Status do Post | Localização exibida (`posts.location`) |
| --------------- | ---------------------------------------- |
| `LOST`          | Deslocamento aleatório estável de 100–300m aplicado antes de salvar. O `geohash` é calculado sobre essa localização já ofuscada. |
| `STREET`        | Exata — o objetivo é ajudar a comunidade a localizar o animal com precisão. |
| `ADOPTION`      | Controlada pelo autor via campo `locationVisibility` (`EXACT` \| `APPROXIMATE` \| `HIDDEN`, enum `LocationVisibility` — ADR-007), padrão `APPROXIMATE`. Quando `HIDDEN`, `location`/`geohash` não são gravados — apenas um texto de bairro/cidade (`LocationBadge`) é exibido. |
| `FOUND`         | Mesma regra de `LOST` (localização sensível, mesmo padrão de ofuscação). |

**Justificativa**

Evita expor o endereço aproximado de tutores sem depender de infraestrutura server-side que o MVP não tem (ADR-001). Aceita uma perda de precisão de 100–300m no matching geográfico como trade-off consciente.

**Consequências**

* `AnimalMatchingService` e `MapService` trabalham apenas com a localização já ofuscada — não existe uma "localização real" reconciliável no MVP para posts `LOST`/`FOUND`.
* Essa política pode ser revisada quando existir Cloud Functions (Fase 2) para permitir reconciliação server-side sem expor a localização exata ao cliente.

**Documentos impactados:** `data-model.md`, `security.md`, `design-system.md`.

---

# ADR-010 — Fluxo e tela de confirmação de match (Match Suggestion)

**Status:** Aceito

**Contexto**

`notifications.type === "animal_match_suggestion"` existia no modelo de dados sem nenhuma tela, componente ou fluxo de resposta associado.

**Alternativas consideradas**

1. Tratar a sugestão apenas como um link para o outro Post, sem tela dedicada.
2. Criar um componente dedicado de comparação lado a lado com resposta explícita.

**Decisão**

Novo componente `MatchSuggestionCard` (ver `design-system.md`), estrutura:

```text
Foto do Post A     Foto do Post B
        "É o mesmo animal?"
   [Sim]    [Não]    [Não sei]
```

Comportamento de cada resposta (aplicado ao `matchSuggestions/{id}` correspondente, ver ADR-005):

* **Sim** → `status: CONFIRMED`, dispara a transaction que cria/atualiza o Animal.
* **Não** → `status: REJECTED`, a sugestão não é refeita para o mesmo par de Posts.
* **Não sei** → `status: SNOOZED`, permanece pendente e pode ser revisitada depois pelo dono do caso — via a lista de sugestões pendentes do próprio usuário (query `matchSuggestions` por `(caseOwnerId, status)`, índice já previsto em `data-model.md` §17), nunca re-marcando a notificação como não lida (a regra de `notifications` só permite `read: true`).

Acessado a partir de uma notificação (`type: "animal_match_suggestion"`).

**Justificativa**

Dá uma superfície de decisão clara e reversível (exceto "Sim", que é definitivo no MVU por ADR-006) ao dono do caso, evitando ambiguidade de UX sobre "o que essa notificação quer que eu faça".

**Documentos impactados:** `design-system.md`, `services.md`, `data-model.md`.

---

# ADR-011 — Busca: simples no MVP via Firestore, Typesense na Fase 2

**Status:** Aceito

**Contexto**

`briefing.md` prometia busca global por nome, espécie, raça, bairro, cidade, usuário, ONG e tags — algo que o Firestore não resolve nativamente (sem full-text search).

**Alternativas consideradas**

1. Implementar Algolia desde o MVP.
2. Implementar Typesense desde o MVP.
3. Reduzir o escopo do MVP para busca simples com os campos já indexados no Firestore, adotando um motor de busca dedicado apenas na Fase 2.

**Decisão**

MVP: busca simples baseada em queries diretas do Firestore, limitada a:

* `username` (prefixo, via range query `>=`/`<=`);
* `species` (enum, igualdade);
* `status` (enum, igualdade).

Fase 2: adotar **Typesense** (self-hosted, open source) para busca full-text (apelido, raça, bairro, tags), substituindo a busca simples sem quebrar a interface do `SearchService`.

**Justificativa**

Typesense foi escolhido sobre Algolia por ser open source e não introduzir custo recorrente por operação de busca, alinhado ao perfil de custo zero do MVP — mas isso é decisão de Fase 2, não bloqueia o lançamento.

**Documentos impactados:** `services.md`, `tech-stack.md`, `briefing.md`.

---

# ADR-012 — Notificações push: limitação aceita no MVP

**Status:** Aceito

**Contexto**

`tech-stack.md` já documentava que o Expo Go no Android não suporta push remoto desde o SDK 53, mas o "alerta comunitário" de animal perdido, descrito em `briefing.md`, presume alcançar usuários que não estão com o app aberto.

**Alternativas consideradas**

1. Bloquear o lançamento do MVP até existir Development Build com push funcionando.
2. Aceitar a limitação: no MVP, o alerta só é visto por quem abrir o app (sincronização via `notifications` + listener do Firestore).

**Decisão**

MVP: sem push remoto obrigatório. Quem abrir o app recebe a notificação sincronizada normalmente (sino de notificações).

Lançamento com push funcionando exige **Development Build (EAS Build)**, tratado como melhoria pós-MVP, não como bloqueador.

**Justificativa**

Não vale atrasar o MVP por uma limitação de plataforma que tem solução conhecida (Dev Build) e não compromete o funcionamento central do produto (o alerta ainda existe e é visível dentro do app).

**Documentos impactados:** `tech-stack.md`, `briefing.md`.

---

# ADR-013 — Rate limits concretos

**Status:** Aceito

**Contexto**

`security.md` deixava rate limits como placeholder (`N posts/hora`), o que levaria cada implementação a inventar um número diferente.

**Decisão**

| Ação | Limite |
| ---- | ------ |
| Criação de Posts | 10 por hora, por usuário |
| Comentários | 30 por hora, por usuário |
| Curtidas | 60 por minuto, por usuário |
| Follows (seguir) | 100 por dia, por usuário |

Reforçado por Security Rules (contagem via campo auxiliar de janela de tempo) e, quando necessário, por verificação no Service antes do envio.

**Documentos impactados:** `security.md`.

---

# ADR-014 — Biblioteca e precisão de geohash

**Status:** Aceito

**Decisão**

Biblioteca oficial: **`geofire-common`**.

Precisão: **9 caracteres** de geohash.

Usado por `PostService` (ao salvar `posts.geohash`), `MapService` (geoqueries por bounding box) e `AnimalMatchingService` (proximidade entre Posts candidatos a match).

**Documentos impactados:** `tech-stack.md`, `data-model.md`, `services.md`.

---

# ADR-015 — Thumbnail do marcador no mapa

**Status:** Aceito

**Decisão**

O marcador do mapa sempre usa a **primeira foto** (`photos[0]`) do Post como thumbnail no MVP.

Seleção manual de "foto de capa" é uma melhoria de Fase 2, não implementada agora.

**Documentos impactados:** `design-system.md`.

---

# ADR-016 — Separação de nomenclatura: papel de usuário vs status de Animal vs conceito de produto

**Status:** Aceito

**Contexto**

"Lar Temporário" era usado simultaneamente como valor de `AnimalStatus`, papel de usuário e conceito de produto — o mesmo termo para três ideias relacionadas, mas distintas.

**Decisão**

```text
UserRole.FOSTER         — o usuário (pessoa/organização) que oferece lares temporários
AnimalStatus.IN_FOSTER  — o animal está, no momento, em um lar temporário
"Programa Lar Temporário" — o conceito de produto/marketing, nunca usado como nome de tipo em código
```

Nunca reutilizar o mesmo identificador de código para os três conceitos.

**Documentos impactados:** `data-model.md`, `coding-standards.md`.

---

# ADR-017 — Verificação de perfis fora do escopo do MVP

**Status:** Fora do escopo do MVP (documentado)

**Decisão**

Verificação de ONGs, clínicas veterinárias e lares temporários é **manual**, feita fora do produto (sem painel administrativo no MVP).

```text
Verificação → realizada manualmente por quem administra o projeto → painel administrativo → Fase 3
```

Isso não é uma lacuna esquecida — é uma decisão consciente de escopo.

**Documentos impactados:** `security.md`.

---

# ADR-018 — O Animal é sempre uma entidade derivada; nunca nasce sozinho

**Status:** Aceito

**Contexto**

Mesmo com o `AnimalMatchingService` documentado, o fluxo simplificado "Post → Animal" ainda sugeria implicitamente que um Animal pudesse ser criado como consequência direta e imediata de um Post.

**Decisão**

O único caminho de criação de um Animal é:

```text
Post → (sem Animal) → Match Suggestion → Confirmação do dono do caso → Animal criado
```

Um Post nunca cria um Animal diretamente, nem mesmo implicitamente. Esta é a síntese arquitetural de ADR-002 e ADR-005, e deve ser tratada como o princípio mais importante do domínio do AniMap: resolve, sozinho, a maior parte da complexidade de consistência do sistema (nenhuma tela ou Service precisa "adivinhar" se um Post já pertence a um Animal — ele simplesmente não pertence, até que a confirmação exista).

**Documentos impactados:** `architecture.md`, `ai-rules.md`.

---

# ADR-019 — Integridade do fluxo de match: id determinístico, `caseOwnerId` derivado e `animalId` write-once

**Status:** Aceito

**Contexto**

Três brechas foram identificadas em auditoria no fluxo de match (ADR-005):

1. `security.md` exigia "não exista outra sugestão `PENDING` para o mesmo par de Posts", mas Security Rules **não conseguem consultar documentos por campo** — com ids aleatórios, essa restrição era inaplicável.
2. `caseOwnerId` era definido livremente pelo cliente na criação da sugestão, sem validação. Um atacante poderia criar uma sugestão entre dois Posts de terceiros, apontar `caseOwnerId` para si mesmo e **auto-confirmar o vínculo**, criando um Animal e escrevendo `animalId` em Posts alheios — quebra direta de ADR-005/018.
3. "Autor do Post original (geralmente o alerta LOST)" não definia o dono do caso quando nenhum dos Posts é `LOST` (ex.: dois Posts `STREET` do mesmo gato de rua — o cenário central do briefing). Nada impedia, ainda, que uma segunda confirmação sobrescrevesse um `animalId` já existente.

**Decisão**

1. **Id determinístico:** `matchSuggestions/{postAId}_{postBId}`, onde `postAId` é **sempre o Post mais antigo** (`createdAt` menor) do par. Mesma estratégia de `likes`/`follows`: a existência do documento elimina duplicatas sem query. Um par `REJECTED` permanece como registro e bloqueia recriação automática.
2. **`caseOwnerId` nunca é escolhido pelo cliente:**
   * se um dos Posts já possui `animalId`, então `caseOwnerId = animals/{animalId}.caseOwnerId`;
   * caso contrário, `caseOwnerId = posts/{postAId}.authorId` (autor do Post mais antigo).
   A Security Rule de criação valida essa derivação via `get()` — uma sugestão com `caseOwnerId` divergente é rejeitada na escrita.
3. **`posts.animalId` é write-once:** só pode ser escrito quando ausente; nunca sobrescrito por outra confirmação. Propor match entre dois Posts que já pertencem a **Animais diferentes** é rejeitado no MVP (merge de Animais é Fase 2, junto com ADR-006).

**Justificativa**

Fecha a única brecha que permitiria vínculo forçado por terceiros (o risco que ADR-005 existe para impedir), usando a estratégia de idempotência já oficial no projeto (ids determinísticos), sem novas dependências.

**Consequências**

* O `AnimalMatchingService.proposeMatch()` ordena o par por `createdAt` antes de montar o id e deriva `caseOwnerId` — nunca aceita esse valor como parâmetro de entrada.
* No caso Victor/Maria, o Post `LOST` de Victor é naturalmente o mais antigo → Victor é o dono do caso, como o produto sempre descreveu.

**Documentos impactados:** `data-model.md`, `security.md`, `services.md`.

---

# ADR-020 — `PostStatus` é imutável após a criação

**Status:** Aceito

**Contexto**

`security.md` permitia ao autor editar `status`, mas as consequências do status são decididas **na criação**: ofuscação de localização (ADR-009) e existência de `lostDetails`/`adoptionDetails` (ADR-003). Mudar `STREET → LOST` manteria pública uma localização exata já gravada (falha de privacidade irreversível — não existe "des-publicar" a coordenada) e quebraria os invariantes 1:1 dos documentos de detalhe.

**Alternativas consideradas**

1. Permitir transição de `status` com regras de re-ofuscação e migração de detalhes.
2. Tornar `status` imutável: correção de engano = excluir e recriar o Post.

**Decisão**

`posts.status` **nunca muda após a criação**. Se o autor errou o status, exclui o Post e cria outro.

O "encerramento" de um caso continua sendo representado exclusivamente por `AnimalStatus` (ADR-002/ADR-008) — nunca por mudança do status do Post.

**Justificativa**

A alternativa 1 é insegura por construção no MVP (a coordenada exata já foi exposta publicamente antes da transição) e exige lógica condicional de migração que multiplica a superfície de bugs. Imutabilidade elimina a classe inteira de problemas.

**Consequências**

* `security.md` remove `status` da lista de campos editáveis pelo autor.
* A pendência de "limpeza de documento de detalhe órfão" registrada em ADR-003 deixa de existir — um Post nunca troca de tipo de detalhe.

**Documentos impactados:** `security.md`, `data-model.md`, `services.md`.

---

# ADR-021 — Alerta comunitário (`LOST_ALERT`) é derivado no cliente no MVP

**Status:** Aceito

**Contexto**

`briefing.md` promete notificar usuários num raio de ~5 km quando um Post `LOST` é criado. Sem Cloud Functions (ADR-001), **ninguém pode executar esse fan-out**: o cliente do autor não conhece os destinatários (a coleção `users` nem armazena localização — decisão correta de privacidade) e não pode escrever `notifications` para N usuários. `NotificationType.LOST_ALERT` existia no modelo sem nenhum produtor possível.

**Decisão**

No MVP, `LOST_ALERT` **nunca é um documento em `notifications`**. O alerta é derivado localmente em cada dispositivo:

```text
Usuário abre o app → cliente roda geoquery (posts LOST recentes, raio ~5 km da localização atual)
                   → exibe seção de alerta no Feed + notificação local (expo-notifications)
```

O valor `LOST_ALERT` do enum fica **reservado** para a Fase 2 (push real com Cloud Functions) e não deve ser escrito no Firestore no MVP.

**Justificativa**

É a única implementação possível sob ADR-001 + ADR-012, e ainda entrega o valor de produto (quem abre o app na região vê o alerta), sem armazenar localização de usuários.

**Consequências**

* Security Rules de `notifications` rejeitam `type == LOST_ALERT` no MVP.
* A "notificação de alerta" não aparece no sino sincronizado entre dispositivos — apenas localmente. Trade-off aceito.

**Documentos impactados:** `data-model.md`, `security.md`, `services.md`, `briefing.md`.

---

# ADR-022 — Unicidade de `username` via coleção de reserva

**Status:** Aceito

**Contexto**

Busca por `username` (ADR-011) e @handles pressupõem unicidade, mas o Firestore não possui constraint única e Security Rules não fazem query por campo — dois usuários poderiam registrar o mesmo username.

**Decisão**

Nova coleção de reserva:

```text
usernames/{usernameLowercase}
{ userId: string }
```

Criar/trocar username é uma **transaction** que: cria a reserva nova (falha se o documento já existir), remove a reserva antiga e atualiza `users/{userId}.username`. Security Rules: criação exige que o documento não exista e que `userId == request.auth.uid`; exclusão apenas pelo próprio dono.

**Consequências**

* `username` é sempre comparado/reservado em lowercase; a exibição preserva o casing de `users.username`.
* `AuthService`/`UserService` encapsulam a reserva — nenhuma tela escreve em `usernames` diretamente.

**Documentos impactados:** `data-model.md`, `security.md`, `services.md`.

---

# ADR-023 — Estratégia de composição do Feed "seguindo" no MVP

**Status:** Aceito

**Contexto**

O Feed é "Posts de quem eu sigo + sugestões", mas queries `in` do Firestore aceitam **no máximo 30 valores** e, sem Cloud Functions, não existe fan-out para uma coleção de feed materializada. A estratégia de composição não estava especificada — duas IAs implementariam paginações incompatíveis.

**Decisão**

O `FeedService` monta o feed por leitura direta:

1. Divide os `authorIds` seguidos em chunks de até 30.
2. Executa queries paralelas `where(authorId in chunk) + orderBy(createdAt desc) + limit(pageSize)`.
3. Faz merge por `createdAt` no cliente, mantendo **um cursor por chunk** (estado interno do `FeedService`, invisível para os Hooks).
4. Sugestões geográficas vêm de uma query separada por `(status, geohash)` e são intercaladas em posições fixas da página.

Limite consciente: com muitos seguidos (>~300, ou seja, >10 chunks) o custo de leitura por página cresce linearmente — aceito no MVP. Feed materializado/fan-out é Fase 2/3 (com Cloud Functions).

**Documentos impactados:** `services.md`, `performance.md`.

---

# ADR-024 — Mapa no MVP: `react-native-maps` no Expo Go; MapLibre adiado para o Development Build

**Status:** ⚠️ **Supersedida por ADR-025** (o projeto adotou Development Build desde o dia zero, então o mapa usa MapLibre diretamente — o paliativo `react-native-maps` desta ADR não é mais usado). Mantida como registro histórico.

**Contexto**

`tech-stack.md` exigia simultaneamente duas coisas incompatíveis: "o app deve funcionar integralmente no Expo Go 54.0.8" e "Mapa: MapLibre React Native". **`@maplibre/maplibre-react-native` é uma biblioteca nativa que não está embutida no Expo Go** — exige Development Build (config plugin + dev client). Este era um bloqueador real de implementação.

**Alternativas consideradas**

1. Abandonar o Expo Go e adotar Development Build já no MVP (resolveria também o push do ADR-012).
2. Usar `react-native-maps` — que **está embutido no Expo Go** — com tiles OpenStreetMap via `UrlTile` no MVP, e migrar para MapLibre quando o projeto adotar Dev Build (mesmo marco do push remoto, ADR-012).

**Decisão**

Alternativa 2. No MVP, `MapService`/tela de mapa usam **`react-native-maps` + `UrlTile` (OpenStreetMap/OpenFreeMap)**. A migração para MapLibre acontece junto com a adoção do Development Build (Fase 2) e fica isolada na Infrastructure Layer (`MapService` e componentes de mapa), sem afetar Hooks ou telas consumidoras.

**Justificativa**

Preserva a restrição mais repetida da documentação (Expo Go puro no MVP) com a menor mudança possível; a camada de infraestrutura já foi desenhada para trocar o provedor de mapa (architecture.md §18).

**Consequências**

* Atribuição do OpenStreetMap obrigatória na UI do mapa.
* Visual do mapa no MVP pode diferir levemente do alvo final (tiles raster sobre `react-native-maps` em vez de estilo vetorial MapLibre) — aceito.
* Nenhuma API key própria é necessária dentro do Expo Go.

**Documentos impactados:** `tech-stack.md`, `architecture.md`, `design-system.md`, `services.md`, `performance.md`.

---

# ADR-025 — Development Build (EAS) desde o dia zero; Expo Go deixa de ser obrigatório

**Status:** Aceito — **supersede parcialmente ADR-012, ADR-024 e revê ADR-021**

**Contexto**

ADR-024 e ADR-012 contornavam a restrição "Expo Go puro" adiando MapLibre e push real para a Fase 2. Auditoria confirmou que essa restrição, embora barata para bootstrapping, bloqueava três capacidades centrais do produto com a mesma causa raiz (MapLibre, push remoto, alerta comunitário real). O dono do projeto decidiu adotar **Development Build desde o início**.

**Decisão**

O MVP roda em **Development Build (EAS Build) desde o dia zero**. O Expo Go **deixa de ser ambiente obrigatório** — é, no máximo, conveniência opcional para telas que não usem módulos nativos fora do runtime do Expo Go.

Consequências diretas nas decisões anteriores:

* **ADR-024 (mapa):** o MVP passa a usar **MapLibre React Native** (alvo original), não mais `react-native-maps` como paliativo. `react-native-maps` deixa de ser exigido. `MapService`/componentes de mapa continuam isolados na Infrastructure Layer.
* **ADR-012 (push):** push remoto (`expo-notifications` + FCM via Dev Build) passa a ser viável no MVP. As notificações in-app via listener do Firestore continuam existindo; push real deixa de ser "pós-MVP".
* **ADR-021 (LOST_ALERT):** o alerta comunitário pode, opcionalmente, evoluir para push real. No entanto, **sem Cloud Functions (ADR-001 permanece)** ainda não há fan-out server-side — então a derivação local do alerta continua sendo o mecanismo base no MVP; push real de alerta amplo continua dependente de Cloud Functions (Fase 2). ADR-021 permanece válido no essencial.

**Justificativa**

Destrava mapa vetorial, push e melhor entrega de notificação com uma única mudança de ambiente; elimina retrabalho de migração Fase 2 (`react-native-maps` → MapLibre) já que a base começa no alvo final.

**Consequências (trade-off aceito)**

* Perde-se a iteração "sem build nativo" do Expo Go; todo teste em device passa a exigir um Development Build (EAS Build) instalado.
* Introduz dependência de EAS Build (perfil `development` em `eas.json`) e possível custo/tempo de build.
* Bibliotecas nativas (MapLibre etc.) passam a ser permitidas — a regra "compatível com Expo Go" em `tech-stack.md`/`coding-standards.md` é substituída por "compatível com o Development Build (Expo SDK 54)".
* ADR-001 (sem Cloud Functions) **não muda** — atomicidade continua via Firestore Transactions + Security Rules.

**Documentos impactados:** `HANDOFF.md`, `tech-stack.md`, `architecture.md`, `design-system.md`, `services.md`, `briefing.md`, `coding-standards.md`, `performance.md`.

---

# ADR-026 — Armazenamento de imagens no Cloudinary (não Firebase Storage)

**Status:** Aceito — **supersede a suposição de Firebase Storage em `security.md`/`tech-stack.md`/`services.md`**

**Contexto**

A documentação (v3) assumia Firebase Storage com regra de path `posts/{authorId}/...`. A implementação real já usa **Cloudinary** (`StorageService`, pasta `animap/posts/{userId}/...`). Auditoria de código apontou o mismatch. O dono do projeto decidiu **manter Cloudinary** e alinhar os docs.

**Decisão**

Uploads de imagem (fotos de Post, avatares) vão para o **Cloudinary**, encapsulados em `StorageService`. O Firebase Storage **não é usado** para imagens no MVP.

Regras/consequências:

* A validação "URL de foto aponta para o Storage do autor" (security.md §posts, era um TODO) **não se aplica** — o Firestore não tem como validar origem de URL Cloudinary. Mitigação: `posts.photos` continua validado por quantidade (≤5) e tipo (string/URL https), e o upload é feito com um **preset de upload restrito** + pasta por `userId` no Cloudinary; moderação de imagem fica para Fase 2.
* Credenciais Cloudinary vivem em env (`EXPO_PUBLIC_CLOUDINARY_*`) — nunca hardcoded. O upload usa unsigned preset (cliente) no MVP; assinatura server-side fica para quando houver backend (Fase 2), consistente com ADR-001.
* Firebase Storage Rules deixam de ser necessárias para imagens.

**Justificativa**

Cloudinary já está implementado e entrega transformação/otimização de imagem (thumbnails, compressão on-the-fly) que reduziria trabalho de `expo-image-manipulator`; manter evita migração desnecessária.

**Consequências (trade-off aceito)**

* Perde-se a validação de origem de imagem via Security Rules (aceito; mitigado por preset restrito + rate limit + moderação futura).
* Uma dependência externa a mais (Cloudinary) fora do ecossistema Firebase.

**Documentos impactados:** `tech-stack.md`, `security.md`, `services.md`, `data-model.md`.

---

# 3. Índice Rápido

| ADR | Tema |
| --- | ---- |
| 001 | Sem Cloud Functions no MVP |
| 002 | Fechar caso de perdido sem editar Post de terceiros |
| 003 | Schema híbrido (Post + lostDetails/adoptionDetails) |
| 004 | Timeline como sequência de AnimalEvent |
| 005 | Matching sempre por sugestão + confirmação |
| 006 | Desvincular Post de Animal — Fase 2 |
| 007 | Enums fechados (Species e convenção geral) |
| 008 | Post.status independente de Animal.status |
| 009 | Precisão de localização por status |
| 010 | Tela de confirmação de match |
| 011 | Busca simples no MVP, Typesense na Fase 2 |
| 012 | Push notification — limitação aceita no MVP |
| 013 | Rate limits concretos |
| 014 | geofire-common, precisão 9 |
| 015 | Thumbnail = primeira foto |
| 016 | Separação de nomenclatura Foster |
| 017 | Verificação fora do MVP |
| 018 | Animal é sempre entidade derivada |
| 019 | Integridade do match: id determinístico, caseOwnerId derivado, animalId write-once |
| 020 | PostStatus imutável após a criação |
| 021 | LOST_ALERT derivado no cliente no MVP |
| 022 | Unicidade de username via coleção de reserva |
| 023 | Estratégia do Feed "seguindo" (chunks de 30 + merge por cursor) |
| 024 | Mapa MVP com react-native-maps; MapLibre na Fase 2 — **supersedida por ADR-025** |
| 025 | Development Build desde o dia zero; Expo Go não obrigatório; MapLibre + push liberados |
| 026 | Imagens no Cloudinary (não Firebase Storage) |
