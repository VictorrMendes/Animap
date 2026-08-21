# AniMap — Coding Standards

**Documento:** `docs/coding-standards.md`

**Versão:** 2.0

**Status:** Oficial

---

# 1. Objetivo

Este documento define os padrões oficiais de desenvolvimento do AniMap.

Todo código produzido para este projeto, independentemente de ser escrito por desenvolvedores humanos ou assistentes de IA (ChatGPT, Claude ou outros), deverá seguir rigorosamente estas convenções.

Os objetivos são:

* manter consistência em toda a base de código;
* facilitar manutenção;
* reduzir bugs;
* facilitar refatorações;
* permitir colaboração entre múltiplas IAs;
* garantir código limpo e previsível.

---

# 2. Princípios Gerais

O projeto adota os princípios de:

* Clean Code
* SOLID (quando aplicável)
* DRY (Don't Repeat Yourself)
* KISS (Keep It Simple)
* Separation of Concerns
* Composition over Inheritance
* Feature First Architecture

Sempre priorizar legibilidade em vez de soluções complexas.

---

# 3. Linguagem

O projeto utiliza exclusivamente:

* TypeScript
* React Native
* Expo SDK 54

Configuração obrigatória:

```json
{
  "strict": true
}
```

O modo `strict` nunca deverá ser desativado.

---

# 4. Uso de TypeScript

## Obrigatório

Sempre tipar:

* funções;
* parâmetros;
* retornos;
* estados;
* props;
* hooks;
* services.

---

## Proibido

Nunca utilizar:

```ts
any
```

Caso o tipo seja desconhecido, utilizar:

```ts
unknown
```

e realizar a validação apropriada.

---

## Interfaces

Preferir `interface` para objetos públicos.

```ts
interface Post {
  id: string;
  authorId: string;
  species: Species;   // enum oficial de data-model.md §3 — nunca "AnimalSpecies" ou outro nome
  nickname: string;
  status: PostStatus;
}
```

---

## Enums de Domínio

Todo vocabulário fechado (`Species`, `PostStatus`, `AnimalStatus`, `UserRole`, `AnimalEventType`, `MatchSuggestionStatus` etc.) é um `enum` TypeScript, com valores em `UPPER_SNAKE_CASE` — nunca union type de string em minúsculo, nunca string livre. Ver [architecture-decisions.md](architecture-decisions.md) ADR-007.

```ts
enum PostStatus {
  STREET = "STREET",
  LOST = "LOST",
  FOUND = "FOUND",
  ADOPTION = "ADOPTION",
}
```

## Type Alias

Utilizar `type` para:

* unions que não representam vocabulário fechado de domínio;
* utility types;
* tipos derivados.

---

# 5. Organização das Features

Cada funcionalidade deverá possuir estrutura própria.

Exemplo:

```text
posts/

components/

hooks/

services/

screens/

types/

utils/

constants/
```

Nunca misturar arquivos de features diferentes. Ver [folder-structure.md](folder-structure.md) para a lista completa de features (`feed`, `posts`, `comments`, `likes`, `followers`, `notifications`, `animals`, `lost`, `adoption`, `map`, entre outras).

---

# 6. Componentes React

Todos os componentes deverão ser:

* funcionais;
* escritos em TypeScript;
* exportados como default apenas quando fizer sentido;
* pequenos;
* reutilizáveis.

Exemplo:

```tsx
export function PostCard() {
    ...
}
```

Evitar componentes com mais de 300 linhas.

Caso ultrapassem esse tamanho, dividir em componentes menores.

---

# 7. Hooks

Toda lógica reutilizável deverá ser extraída para Hooks.

Exemplo:

```ts
usePosts()

useFeed()

useFollow()

useComments()

useLikes()

useNearbyPosts()

useLocation()

useCamera()
```

Hooks nunca devem conter renderização.

---

# 8. Services

Toda comunicação com Firebase deverá ocorrer através de Services.

Exemplo:

```ts
PostService

FeedService

FollowService

LikeService

CommentService

AnimalService

AuthService

MapService

StorageService
```

É proibido acessar Firebase diretamente nas telas.

Fluxo correto:

Tela

↓

Hook

↓

Service

↓

Firebase

Ver [services.md](services.md) para a lista completa e a responsabilidade de cada Service.

---

# 9. Stores

Utilizar Zustand.

As Stores devem conter apenas estado global.

Exemplos:

* autenticação;
* usuário;
* filtros do Feed e do Mapa;
* tema.

Nunca armazenar dados temporários (ex.: rascunho de um Post) em estado global.

---

# 10. Formulários

Todos os formulários deverão utilizar:

* React Hook Form;
* Zod.

Nunca utilizar `useState` para controlar formulários completos.

---

# 11. Validação

Toda entrada de dados deve ser validada.

Primeiro:

Frontend

Depois:

Backend

Nunca confiar apenas na interface.

---

# 12. Imports

Ordem obrigatória:

```ts
// React

// Bibliotecas externas

// Shared

// Feature

// Assets

// Styles
```

Separar grupos por uma linha em branco.

---

# 13. Nomenclatura

## Componentes

PascalCase

```text
PostCard

FeedCard

CommentCard

PrimaryButton
```

---

## Hooks

Sempre iniciar com:

```text
use
```

Exemplo:

```text
usePosts

useFeed

useLocation

useCamera
```

---

## Services

Sempre terminar com:

```text
Service
```

Exemplo:

```text
PostService

FeedService

MapService
```

---

## Stores

Sempre terminar com:

```text
Store
```

---

## Tipos

PascalCase

```text
Post

Animal

User
```

`Sighting` nunca deve ser utilizado como nome de tipo ou entidade — o termo oficial é `Post`.

---

## Arquivos

Componentes:

```text
PostCard.tsx
```

Hooks:

```text
usePosts.ts
```

Services:

```text
PostService.ts
```

---

# 14. Constantes

Nunca utilizar strings mágicas.

Exemplo:

Errado:

```ts
status === "lost"
```

Correto:

```ts
PostStatus.LOST
```

---

# 15. Enumerações

Preferir:

```ts
enum
```

ou objetos imutáveis.

Nunca espalhar strings repetidas.

---

# 16. Estilização

Utilizar exclusivamente:

NativeWind

Tokens do tema

É proibido:

* repetir estilos;
* criar cores fixas;
* utilizar valores arbitrários.

Sempre utilizar o Design System.

---

# 17. Comentários

Comentários apenas quando realmente necessários.

Evitar comentar código óbvio.

Priorizar nomes claros.

---

# 18. Tratamento de Erros

Todo Service deve tratar erros.

Nunca utilizar:

```ts
catch {}
```

Erros devem:

* ser registrados;
* possuir mensagem amigável;
* retornar resultado consistente.

---

# 19. Async/Await

Utilizar sempre:

```ts
async / await
```

Evitar Promise Chains.

---

# 20. Logs

Durante desenvolvimento:

```ts
console.log()
```

Permitido.

Antes da produção:

Todos deverão ser removidos.

---

# 21. Performance

Utilizar:

* useMemo
* useCallback
* React.memo

Somente quando existir ganho real.

Evitar otimizações prematuras.

Ver [performance.md](performance.md) para regras específicas do Feed, listas e mapa.

---

# 22. Componentes Compartilhados

Antes de criar um componente novo:

Verificar se já existe equivalente.

Evitar duplicação.

---

# 23. Firebase

Todo acesso deverá passar pelos Services.

Nunca utilizar Firestore diretamente dentro de:

* Screens
* Components
* Hooks de UI

---

# 24. Navegação

Utilizar exclusivamente:

Expo Router.

Nunca utilizar React Navigation manualmente.

---

# 25. Dependências

Antes de adicionar uma biblioteca:

Verificar:

* compatibilidade com Expo SDK 54;
* compatibilidade com Development Build (Expo SDK 54);
* manutenção ativa;
* licença;
* tamanho;
* necessidade real.

Nenhuma dependência poderá ser adicionada sem justificativa técnica. Ver [tech-stack.md](tech-stack.md).

---

# 26. Organização de Código

Uma função deve possuir apenas uma responsabilidade.

Evitar funções com mais de 50 linhas.

Caso necessário:

Extrair funções auxiliares.

---

# 27. Estrutura de Pastas

Nunca criar novas pastas sem necessidade.

Sempre seguir:

* Feature First;
* Shared Components;
* Shared Hooks;
* Shared Services.

---

# 28. Regras para o Feed

O Feed é a tela principal do produto — segue padrões próprios além dos gerais:

* Toda listagem do Feed deve usar `@shopify/flash-list`, nunca `FlatList` ou `.map()` dentro de `ScrollView`.
* Cada item do Feed (`PostCard`/`FeedCard`) deve ser memoizado com `React.memo`.
* Ações do usuário no Feed (curtir, salvar, seguir) devem aplicar atualização otimista via TanStack Query antes da confirmação do backend.
* O Feed nunca deve assumir agrupamento de Posts por Animal — cada item do Feed representa um Post individual, exceto quando o próprio Post já possui um `animalId` confirmado.
* Paginação do Feed sempre por cursor, nunca por offset. Ver [performance.md](performance.md).

---

# 29. Regras para Componentes Sociais

Aplicável a curtidas, comentários, seguidores e notificações:

* Todo botão de interação (`LikeButton`, `FollowButton`, `ShareButton`) deve refletir o estado atual do usuário (curtido/não curtido, seguindo/não seguindo) vindo do cache do TanStack Query, nunca de um estado local desincronizado.
* Contadores exibidos na UI (`likesCount`, `commentsCount`, `followersCount`) são sempre lidos do documento desnormalizado — nunca recalculados no cliente somando documentos individuais.
* Comentários devem ser paginados, nunca carregados por completo de uma vez.
* Notificações devem ser lidas via listener/hook (`useNotifications`), nunca via polling manual.
* Todo componente social novo deve reutilizar os componentes já definidos em [design-system.md](design-system.md) antes de criar um novo.

---

# 30. Documentação

Toda nova funcionalidade deverá atualizar:

* arquitetura;
* modelo de dados;
* services;
* documentação da feature.

O código nunca deve evoluir sem documentação correspondente.

---

# 31. Regras para ChatGPT e Claude

As IAs devem obrigatoriamente:

* seguir todos os documentos da pasta `docs/`, especialmente [ai-rules.md](ai-rules.md) e [architecture-decisions.md](architecture-decisions.md);
* tratar o Post como entidade central e o Animal como entidade opcional;
* reutilizar componentes existentes;
* evitar duplicação de código;
* respeitar o Design System;
* manter compatibilidade com Expo SDK 54;
* manter compatibilidade com Development Build (Expo SDK 54);
* nunca alterar decisões arquiteturais sem documentação;
* gerar código legível, modular e reutilizável;
* priorizar simplicidade em vez de complexidade.

---

# 32. Checklist de Revisão

Antes de considerar qualquer implementação concluída, verificar:

* Código tipado em TypeScript.
* Nenhum uso de `any`.
* Compatível com Expo SDK 54.
* Compatível com Development Build (Expo SDK 54).
* Segue o Design System.
* Segue a arquitetura oficial.
* Não possui código duplicado.
* Utiliza Services.
* Utiliza Hooks corretamente.
* Utiliza componentes compartilhados.
* Não acessa Firebase diretamente.
* Não introduz vínculo automático entre Post e Animal.
* Está documentado quando necessário.

Este checklist é obrigatório para todas as Pull Requests, revisões de código e implementações geradas por IA.
