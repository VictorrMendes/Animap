# AniMap — Software Architecture

**Documento:** `docs/architecture.md`

**Versão:** 2.0

**Status:** Oficial

---

# 1. Objetivo

Este documento define a arquitetura oficial do AniMap.

Todas as implementações, decisões técnicas e novas funcionalidades deverão seguir rigorosamente esta arquitetura.

Este documento possui prioridade sobre qualquer sugestão gerada por IA.

Caso exista conflito entre uma implementação e este documento, este documento prevalece — e caso a ambiguidade já tenha sido resolvida em [architecture-decisions.md](architecture-decisions.md), a ADR correspondente prevalece sobre a leitura literal deste documento.

---

# 2. Visão Geral

AniMap **não é apenas um aplicativo de mapa**.

AniMap é uma **rede social geolocalizada para proteção animal**.

O centro da experiência é o **Feed social**. O mapa é apenas uma das formas de visualizar as publicações feitas pela comunidade.

Inspirações de produto:

* **Instagram** — feed, perfis, curtidas, comentários, seguidores;
* **Pokémon GO** — exploração geolocalizada através do mapa;
* **iNaturalist** — registros geolocalizados feitos pela comunidade.

O aplicativo será desenvolvido utilizando uma arquitetura modular, escalável e orientada a funcionalidades (Feature First), priorizando reutilização de código, simplicidade e facilidade de manutenção.

O projeto será desenvolvido em conjunto por ChatGPT e Claude, sendo esta documentação a principal fonte de verdade para ambas as IAs.

---

# 3. Os Quatro Pilares do Produto

## 3.1 Rede Social

Todo usuário possui um perfil próprio e pode:

* publicar;
* seguir e deixar de seguir outros usuários;
* curtir publicações;
* comentar;
* salvar publicações;
* compartilhar publicações;
* visualizar o perfil de outros usuários.

O Feed segue o modelo do Instagram: o usuário vê principalmente publicações de quem segue, complementadas por sugestões baseadas em localização, animais próximos, animais perdidos na região e oportunidades de adoção.

## 3.2 Publicações (Post)

A entidade central do sistema é o **Post**, não o Animal.

Toda publicação contém:

* foto;
* legenda;
* localização;
* data;
* autor;
* espécie;
* apelido dado pelo autor da publicação;
* status (animal de rua, perdido, encontrado, adoção etc.).

Uma publicação sempre pertence a um usuário. Publicações são independentes entre si até que existam evidências suficientes para vinculá-las a um Animal.

## 3.3 Animal (entidade opcional)

Um Animal **nunca** é criado automaticamente e **nunca nasce sozinho** — ver [architecture-decisions.md](architecture-decisions.md) ADR-018, o princípio mais importante do domínio do AniMap:

```text
Post → (sem Animal) → Match Suggestion → Confirmação do dono do caso → Animal criado
```

O sistema nunca deve assumir que duas publicações representam o mesmo animal. Inicialmente existem apenas Posts, cada um tratado como um registro independente.

Quando houver evidências suficientes, múltiplas publicações podem ser propostas como o mesmo Animal através de uma `matchSuggestion`, avaliada por proximidade geográfica e espécie (e, futuramente, reconhecimento por IA). Essa proposta só se torna um Animal de fato quando o **dono do caso** (o autor do Post original) confirma explicitamente — nunca por decisão automática do algoritmo nem por votação aberta da comunidade (ver ADR-005).

Enquanto esse vínculo não é confirmado, cada publicação permanece independente, com seu próprio apelido, sua própria localização e seu próprio histórico de interações.

## 3.4 Mapa

O mapa exibe **publicações**, não animais.

Se três pessoas fotografarem o mesmo gato na mesma praça, inicialmente existirão três marcadores — um por publicação. Cada marcador representa um registro diferente, feito por um usuário diferente, com um apelido diferente.

Posteriormente, quando publicações forem vinculadas ao mesmo Animal, esses registros poderão ser agrupados visualmente no mapa (clusterização por Animal).

O mapa é uma **visualização geográfica dos Posts** — nunca a funcionalidade principal do produto.

---

# 4. Apelidos

O apelido pertence à **Publicação**, nunca ao Animal.

Exemplo:

* Victor encontrou um gato e o chamou de **Chico**.
* Maria encontrou o mesmo gato (sem saber que é o mesmo) e o chamou de **Pretinho**.
* Carlos chamou o mesmo animal de **Frajola**.

Todos esses apelidos coexistem, pois pertencem a publicações distintas, feitas por pessoas distintas.

Caso os três Posts sejam futuramente vinculados ao mesmo Animal, o Animal passará a possuir uma lista de apelidos conhecidos (`knownNicknames`), mas nenhum desses apelidos se torna o "nome oficial" do animal. Um apelido é sempre uma percepção individual, nunca uma verdade absoluta.

---

# 5. Timeline do Animal

Quando um Animal consolidado existir (ou seja, quando Posts tiverem sido vinculados a ele), ele possuirá uma **Timeline**, formada pela ordenação cronológica das publicações e eventos associados a ele.

Exemplo:

```
Victor publicou "Chico"
        ↓
Maria publicou "Pretinho"
        ↓
ONG informou vacinação
        ↓
Lar temporário
        ↓
Disponível para adoção
        ↓
Adotado
```

A Timeline representa a história consolidada do animal e é construída inteiramente a partir dos Posts vinculados a ele — nunca é digitada manualmente como um campo independente.

---

# 6. Arquitetura em Camadas

O AniMap adota uma arquitetura em camadas, separando responsabilidades de forma clara.

```
┌───────────────────────────────┐
│        Presentation Layer     │
│  Screens • Components • UI    │
└───────────────────────────────┘
               │
               ▼
┌───────────────────────────────┐
│        Application Layer      │
│ Hooks • Stores • Controllers  │
└───────────────────────────────┘
               │
               ▼
┌───────────────────────────────┐
│          Domain Layer         │
│ Business Rules • Models       │
└───────────────────────────────┘
               │
               ▼
┌───────────────────────────────┐
│     Infrastructure Layer      │
│ Firebase • Maps • Storage     │
└───────────────────────────────┘
```

Cada camada possui responsabilidades específicas e não deve assumir funções pertencentes a outra camada.

---

# 7. Camadas da Arquitetura

## Presentation Layer

Responsável exclusivamente pela interface do usuário: Feed, telas de Post, Mapa, perfis, comentários, notificações, animações e navegação.

Não é permitido:

* acessar diretamente o Firestore;
* conter regras de negócio (ex.: decidir se dois Posts pertencem ao mesmo Animal);
* realizar validações complexas;
* realizar chamadas HTTP ou Firebase diretamente.

Toda comunicação deve ocorrer através dos Hooks e Services.

---

## Application Layer

Responsável por coordenar a aplicação.

Contém:

* Hooks (`usePosts`, `useFeed`, `useFollow`, `useComments`, `useLikes`);
* Zustand Stores;
* Controllers;
* Providers.

É a camada intermediária entre a interface e a lógica de negócio.

---

## Domain Layer

Contém todas as regras de negócio.

Exemplos:

* matching de Animais a partir de Posts (`AnimalMatchingService`);
* construção da Timeline de um Animal;
* regras de adoção;
* regras de publicações (Posts);
* regras de animais perdidos;
* validações de domínio.

Nenhuma regra de negócio deve ficar na interface. Em especial: a decisão de vincular dois Posts ao mesmo Animal é sempre uma regra de domínio, nunca uma inferência da UI.

---

## Infrastructure Layer

Responsável pela comunicação com serviços externos.

Exemplos:

* Firebase Authentication;
* Firestore;
* Storage;
* react-native-maps + OpenStreetMap (MVP — ADR-024; MapLibre na Fase 2 com Dev Build);
* Expo Location;
* Expo Notifications.

Toda integração externa deverá estar isolada nesta camada.

Por [architecture-decisions.md](architecture-decisions.md) ADR-001, o MVP **não possui uma camada de backend serverless** (sem Cloud Functions). Operações que precisam de atomicidade multi-documento (contadores, vínculo de Animal, notificações) são resolvidas dentro da própria Infrastructure Layer via Firestore Transactions, chamadas pelos Services — nunca por uma função server-side.

---

# 8. Organização por Funcionalidades

O projeto utiliza a arquitetura **Feature First**.

Cada funcionalidade é completamente isolada.

```
features/

feed/
posts/
comments/
likes/
followers/
notifications/
animals/
lost/
adoption/
auth/
map/
profile/
settings/
```

Cada feature deve possuir seus próprios componentes, hooks, serviços e tipos. Ver [folder-structure.md](folder-structure.md) para o detalhamento completo de cada pasta.

---

# 9. Fluxo de Dados

O fluxo oficial da aplicação é unidirecional.

```
Usuário → Tela → Hook → Service → Firebase → Service → Hook → Tela
```

A interface nunca deve acessar diretamente o banco de dados.

---

# 10. Princípios Arquiteturais

## Single Responsibility

Cada componente deve possuir apenas uma responsabilidade.

## Separation of Concerns

Interface, lógica e infraestrutura permanecem separadas.

## Composition over Inheritance

Sempre preferir composição de componentes.

## Reutilização

Qualquer código repetido deve ser transformado em componente, hook ou utilitário compartilhado.

## Escalabilidade

Toda nova funcionalidade deve ser pensada para crescer sem necessidade de refatorações profundas.

## Independência dos Posts

Nenhuma funcionalidade deve assumir, inferir ou forçar automaticamente que dois Posts pertencem ao mesmo Animal. A vinculação é sempre um processo explícito e controlado pelo `AnimalMatchingService`, nunca um efeito colateral de outra operação.

---

# 11. Navegação

O aplicativo utiliza Expo Router.

Estrutura principal:

```
Splash
   ↓
Autenticação
   ↓
Bottom Tabs
   ├── Feed
   ├── Mapa
   ├── Registrar (novo Post)
   ├── Perdidos
   ├── Adoção
   └── Perfil
```

Fluxos secundários (detalhe de Post, comentários, perfil de outro usuário, timeline de Animal) serão implementados utilizando Stack Navigation.

---

# 12. Estado Global

Estado global será utilizado apenas quando realmente necessário.

Responsabilidades do Zustand:

* usuário autenticado;
* configurações;
* filtros globais (do Feed e do Mapa);
* tema;
* permissões.

Estados temporários (ex.: rascunho de um Post em edição) deverão permanecer locais ao componente ou em cache do TanStack Query.

---

# 13. Comunicação com Backend

Toda comunicação com o Firebase deverá ocorrer através dos Services.

Exemplo:

```
Tela → Hook → PostService → Firestore
```

Nunca utilizar Firebase diretamente dentro de componentes React.

---

# 14. Estrutura de Componentes

Componentes são divididos em três categorias.

## Shared Components

Componentes reutilizáveis entre features. Exemplos: `Button`, `Card`, `Input`, `Avatar`, `Badge`, `Chip`.

## Feature Components

Componentes específicos de uma funcionalidade. Exemplos: `PostCard`, `FeedCard`, `CommentCard`, `AnimalTimeline`.

Ver [design-system.md](design-system.md) para a lista completa de componentes.

## Screen Components

Representam páginas completas (ex.: `FeedScreen`, `PostDetailScreen`, `ProfileScreen`).

---

# 15. Gerenciamento de Estado

Utilizar:

* Zustand para estado global;
* TanStack Query para cache de dados remotos (Feed, Posts, comentários, notificações);
* React Hook Form para formulários;
* Estado local para interações simples (ex.: like otimista antes da confirmação do backend).

Não utilizar Redux.

---

# 16. Estratégia Offline

O aplicativo deverá continuar funcional mesmo sem internet.

Requisitos:

* cache local do Feed e dos Posts já carregados;
* sincronização automática ao reconectar;
* fila de operações (curtidas, comentários, novos Posts);
* reenvio automático.

Uploads pendentes (fotos de novos Posts) deverão ser enviados quando a conexão retornar.

---

# 17. Escalabilidade

A arquitetura foi planejada para suportar futuras expansões, sem exigir alteração estrutural:

* reconhecimento por IA para o `AnimalMatchingService`;
* painel administrativo;
* versão Web;
* API pública;
* organizações verificadas (ONGs, clínicas veterinárias, lares temporários);
* múltiplas espécies.

---

# 18. Dependências Externas

As integrações externas deverão ser isoladas na camada de Infraestrutura.

Atualmente:

* Firebase (Auth, Firestore, Storage);
* react-native-maps (MVP) / MapLibre (Fase 2 — ADR-024);
* OpenStreetMap;
* Expo APIs.

Caso uma tecnologia seja substituída futuramente, apenas a camada de infraestrutura deverá sofrer alterações. Ver [tech-stack.md](tech-stack.md) para a lista completa.

---

# 19. Padrões Arquiteturais

O projeto adota os seguintes padrões:

* Feature First;
* Layered Architecture;
* Service Pattern;
* Repository-like Service Layer;
* Composition Pattern;
* Hook Pattern.

---

# 20. Restrições Arquiteturais

É proibido:

* acessar Firestore diretamente nas telas;
* utilizar `any`;
* criar componentes duplicados;
* criar lógica de negócio em componentes;
* utilizar estilos inline complexos;
* quebrar a estrutura Feature First;
* adicionar bibliotecas sem documentação prévia;
* tratar o mapa como a funcionalidade principal do produto;
* assumir automaticamente que dois Posts pertencem ao mesmo Animal;
* transformar um Post em Animal sem passar pela confirmação explícita do dono do caso (ADR-005/018);
* armazenar o apelido no Animal como se fosse um nome oficial;
* editar o `status` ou qualquer campo de um Post de outro usuário (ADR-002);
* implementar Cloud Functions no MVP sem antes revisitar ADR-001.

---

# 21. Evolução da Arquitetura

Toda alteração arquitetural deverá:

1. ser documentada;
2. possuir justificativa técnica;
3. manter retrocompatibilidade quando possível;
4. atualizar a documentação correspondente em todos os documentos impactados.

Nenhuma mudança estrutural poderá ocorrer apenas através da implementação do código.

---

# 22. Fonte Oficial

Este documento representa a arquitetura oficial do AniMap.

ChatGPT, Claude e qualquer outro agente de IA deverão utilizá-lo como referência obrigatória durante todo o desenvolvimento do projeto.

Em caso de conflito entre código, documentação e sugestões, a ordem de prioridade será:

1. `HANDOFF.md`
2. [architecture-decisions.md](architecture-decisions.md)
3. Documentação oficial (`docs/`)
4. Arquitetura definida neste documento
5. Código existente
6. Sugestões das IAs

Qualquer desvio deverá ser previamente documentado e justificado.
