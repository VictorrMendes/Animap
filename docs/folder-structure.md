# AniMap — Folder Structure

**Documento:** `docs/folder-structure.md`

**Versão:** 1.0

**Status:** Oficial

---

# 1. Objetivo

Este documento define a estrutura oficial de pastas do AniMap, seguindo o padrão **Feature First**.

Toda nova funcionalidade deve ser criada dentro de `src/features/`, nunca solta em outras pastas.

---

# 2. Estrutura Raiz

```
src/
  app/               # Rotas do Expo Router
  features/          # Uma pasta por funcionalidade (Feature First)
  shared/            # Componentes, hooks, services e utils compartilhados
  theme/             # Tokens do Design System
  types/             # Tipos globais compartilhados entre features
  constants/         # Constantes globais (enums, status, etc.)
  assets/            # Imagens, ícones, fontes
```

---

# 3. Features

O Feed é a experiência principal do produto — por isso `feed/` e `posts/` são as features centrais do app, e todas as demais features sociais orbitam em torno delas.

```
features/
  feed/            # Tela principal: feed de publicações, sugestões, filtros
  posts/           # CRUD de Post, tela de criação, detalhe do Post
  comments/        # Comentários em um Post
  likes/           # Curtidas em Posts e comentários
  followers/       # Seguir / deixar de seguir, listas de seguidores/seguindo
  notifications/   # Notificações in-app (curtida, comentário, seguidor, alerta de perdido)
  animals/         # Perfil consolidado de Animal (quando existir), Timeline, apelidos conhecidos, fluxo de Match Suggestion (MatchSuggestionCard)
  lost/            # Animais perdidos, alerta comunitário, encerramento de caso
  adoption/         # Publicações de adoção, status, interessados
  map/              # Visualização geográfica dos Posts, clusterização, filtros do mapa
  auth/             # Login, cadastro, sessão
  profile/          # Perfil do usuário, publicações do usuário, editar perfil
  settings/         # Preferências, tema, conta
```

Cada feature segue a mesma estrutura interna:

```
features/posts/
  components/      # Componentes específicos da feature (ex.: PostCard, PostHeader)
  hooks/           # Hooks específicos da feature (ex.: usePosts, useCreatePost)
  services/        # Comunicação com Firebase (ex.: PostService)
  screens/         # Telas completas da feature
  types/           # Tipos específicos da feature (ex.: Post, PostStatus)
  utils/           # Funções auxiliares da feature
  constants/       # Constantes específicas da feature
```

Nunca misturar arquivos de features diferentes (ex.: um componente de `comments/` não deve viver dentro de `posts/`).

---

# 4. Shared

```
shared/
  components/      # Button, Card, Input, Avatar, Badge, Chip, BottomSheet, Modal...
  hooks/           # useDebounce, useLocation, useCamera...
  services/         # StorageService, GeoService (utilitários genéricos, não de domínio)
  stores/           # Zustand stores globais (AuthStore, SettingsStore...)
  utils/            # Funções utilitárias puras (formatação de data, geo, etc.)
```

Antes de criar um componente/hook/service novo, verificar se já existe um equivalente em `shared/`.

---

# 5. Relação entre Features

```
feed/  ──consome──▶  posts/, likes/, comments/, followers/, animals/
map/   ──consome──▶  posts/
lost/  ──consome──▶  posts/, notifications/, animals/ (via AnimalMatchingService — sem lógica de matching própria, ver ADR-002)
adoption/ ──consome──▶ posts/
animals/ ──consome──▶ posts/, notifications/ (via AnimalMatchingService/matchSuggestions, ver ADR-005)
```

`feed/` e `map/` nunca definem regras de negócio próprias sobre Posts ou Animais — elas apenas consomem os hooks e services expostos por `posts/` e `animals/`.

---

# 6. Regras para ChatGPT e Claude

* Nunca criar uma nova pasta de feature sem justificativa e sem atualizar este documento.
* Sempre seguir a estrutura interna padrão (`components/hooks/services/screens/types/utils/constants`).
* Nunca duplicar um componente/hook/service que já existe em `shared/` ou em outra feature.
* Toda regra de negócio sobre Animal (matching, timeline) vive em `features/animals/`, nunca dentro de `feed/` ou `map/`.
