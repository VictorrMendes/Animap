# AniMap — Performance

**Documento:** `docs/performance.md`

**Versão:** 2.0

**Status:** Oficial

---

# 1. Objetivo

Este documento define as otimizações de performance obrigatórias do AniMap, com foco especial no Feed — a experiência principal do produto — além do Mapa e do modo offline.

---

# 2. Feed

* O Feed é a tela mais acessada do app e deve ser tratada como caminho crítico de performance.
* Renderizar o Feed com `@shopify/flash-list`, nunca com `FlatList` ou `ScrollView` com `.map()`.
* Cada `PostCard` deve ser memoizado (`React.memo`) para evitar re-renderizações desnecessárias ao curtir/comentar em outro item da lista.
* Ações otimistas: curtir um Post deve atualizar a UI imediatamente (optimistic update via TanStack Query), revertendo apenas em caso de erro confirmado do backend.

---

# 3. Infinite Scroll / Paginação

* O Feed, a lista de comentários e a lista de Posts do perfil devem usar paginação por cursor (Firestore `startAfter`), nunca `offset`.
* Implementar via `useInfiniteQuery` do TanStack Query.
* Tamanho de página recomendado: 10–20 itens por carregamento.
* Pré-carregar a próxima página ao atingir ~70% do scroll da página atual (threshold do `FlashList`), evitando espera perceptível pelo usuário.

---

# 4. Cache de Imagens

* Utilizar `expo-image` para todas as fotos de Posts, avatares e miniaturas — nunca o componente `Image` padrão do React Native.
* Habilitar cache em disco e memória (`cachePolicy="memory-disk"`).
* Utilizar placeholders (blurhash ou cor sólida) enquanto a imagem carrega, evitando "pulos" de layout no Feed.
* Fotos enviadas pelo usuário devem ser comprimidas/redimensionadas (`expo-image-manipulator`) antes do upload — reduz tempo de upload e custo de Storage/bandwidth no download por outros usuários.

---

# 5. Lazy Loading

* Comentários de um Post: carregar apenas os primeiros N ao abrir o detalhe, com "carregar mais" sob demanda.
* Timeline do Animal: carregar eventos sob demanda, não a timeline inteira de uma vez.
* Telas fora da rota ativa (tabs não visitadas) não devem disparar fetch de dados até serem focadas (`useFocusEffect` / `enabled` do TanStack Query).

---

# 6. Clusterização do Mapa

* O mapa exibe Posts, não Animais — em áreas densas, múltiplos marcadores devem ser agrupados visualmente em clusters por proximidade geográfica (geohash), expandindo ao dar zoom. No MVP a renderização é via `react-native-maps` (ADR-024); a clusterização é feita em cima dos dados já limitados pela bounding box (agrupamento por prefixo de geohash), sem biblioteca nativa adicional.
* Geoqueries do `MapService` devem ser limitadas à área visível do mapa (bounding box), nunca carregar todos os Posts do banco de uma vez.
* Marcadores fora da viewport atual não devem ser renderizados.

---

# 7. Paginação Geral

Aplicar paginação por cursor em qualquer lista potencialmente longa:

* Feed;
* comentários;
* seguidores/seguindo;
* Posts do perfil;
* notificações;
* Posts vinculados a um Animal (Timeline).

---

# 8. Cache Offline

* TanStack Query mantém cache local dos dados já buscados (Feed, Posts, perfil), permitindo visualização mesmo sem conexão.
* Ações realizadas offline (curtir, comentar, criar Post) devem entrar em uma fila local e ser sincronizadas automaticamente ao reconectar.
* **Atenção (restrição do Firestore):** Transactions **não funcionam offline** — exigem ida ao servidor. Como toda operação multi-documento do AniMap é uma transaction (ADR-001), a fila offline é obrigatoriamente uma construção da aplicação: a ação offline atualiza a UI otimisticamente e entra na fila; ao reconectar, o Service **reexecuta a transaction** normalmente. Nunca substituir a transaction por batched writes "porque funcionam offline" — batched writes não podem ler contadores e violariam ADR-001.
* Uploads de fotos pendentes devem ser retomados automaticamente quando a conexão retornar.

---

# 9. Memoização

* Utilizar `useMemo`, `useCallback` e `React.memo` somente quando houver ganho real mensurável (ex.: itens de lista, cálculos de distância/geohash).
* Evitar otimização prematura em componentes simples sem impacto de performance percebido.

---

# 10. Regras para ChatGPT e Claude

* Sempre usar `@shopify/flash-list` em qualquer lista do Feed, comentários, seguidores ou notificações.
* Sempre usar `expo-image` em vez do `Image` padrão para fotos de Posts e avatares.
* Sempre implementar paginação por cursor em listas que podem crescer.
* Nunca carregar o mapa inteiro sem geoquery limitada à área visível.
* Nunca bloquear a UI do Feed esperando confirmação do backend em ações de curtir — sempre aplicar update otimista.
