> **⚠️ DOCUMENTO ARQUIVADO — SUPERADO A PARTIR DA v2.0 DA DOCUMENTAÇÃO**
>
> Este arquivo é uma transcrição de uma conversa de planejamento sobre *como estruturar* a documentação do projeto — não é, e nunca foi, um documento normativo em si. A estrutura de pastas de documentação proposta aqui (`00-project-vision.md`, `02-tech-stack.md` etc.) foi parcialmente adotada, mas os nomes de arquivo reais em `docs/` não usam prefixo numérico (ver [`HANDOFF.md`](../HANDOFF.md) para a lista oficial e atual).
>
> Para qualquer implementação, consultar exclusivamente os documentos oficiais listados em [`HANDOFF.md`](../HANDOFF.md):
> [architecture.md](architecture.md) · [tech-stack.md](tech-stack.md) · [folder-structure.md](folder-structure.md) · [coding-standards.md](coding-standards.md) · [design-system.md](design-system.md) · [data-model.md](data-model.md) · [services.md](services.md) · [security.md](security.md) · [performance.md](performance.md) · [ai-rules.md](ai-rules.md)
>
> Este arquivo é mantido apenas como registro histórico da evolução do planejamento da documentação.

---

Nesse caso, o documento muda completamente de categoria. O que você precisa não é um **briefing de produto**, e sim um documento que sirva como **fonte única de verdade para as IAs** (ChatGPT e Claude) durante todo o desenvolvimento.

Na engenharia de software esse tipo de documento costuma ser chamado de:

* **Technical Design Document (TDD)**
* **Software Architecture Document (SAD)**
* **Engineering Specification**
* **Project Blueprint**

Para um projeto desenvolvido praticamente 100% por IA, eu faria um documento muito mais completo, parecido com a documentação usada por empresas grandes. A ideia é que qualquer IA consiga entender a arquitetura e produzir código consistente sem "reinventar" decisões a cada conversa.

Eu estruturaria assim:

---

# 1. Visão do Projeto

* Objetivo
* Escopo
* Público
* Filosofia do projeto
* Princípios de arquitetura

---

# 2. Arquitetura Geral

Diagrama completo

```
App Mobile

↓

Presentation Layer

↓

Application Layer

↓

Domain Layer

↓

Infrastructure Layer

↓

Firebase

↓

OpenStreetMap
```

Explicando cada camada.

---

# 3. Stack Tecnológica

Muito mais detalhada.

Por exemplo:

| Camada         | Tecnologia           | Motivo |
| -------------- | -------------------- | ------ |
| Mobile         | React Native         |        |
| Framework      | Expo SDK             |        |
| Linguagem      | TypeScript           |        |
| Navegação      | Expo Router          |        |
| Estado Global  | Zustand              |        |
| Formulários    | React Hook Form      |        |
| Validação      | Zod                  |        |
| Backend        | Firebase             |        |
| Banco          | Firestore            |        |
| Storage        | Firebase Storage     |        |
| Autenticação   | Firebase Auth        |        |
| Mapas          | MapLibre             |        |
| Tiles          | OpenStreetMap        |        |
| Geolocalização | Expo Location        |        |
| Cache          | TanStack Query       |        |
| Datas          | date-fns             |        |
| Logs           | Firebase Crashlytics |        |
| Analytics      | Firebase Analytics   |        |

---

# 4. Estrutura do Projeto

```
src/

app/

features/

shared/

components/

hooks/

services/

store/

theme/

utils/

assets/

constants/

types/
```

Explicar responsabilidade de cada pasta.

---

# 5. Convenções de Código

Por exemplo:

* TypeScript Strict
* Nunca usar any
* Componentes funcionais
* Hooks separados
* Services isolados
* UI desacoplada da lógica
* Imports absolutos
* Barrel exports

---

# 6. Padrões Arquiteturais

Por exemplo:

Feature First

```
features/

animals/

components/

hooks/

services/

screens/

types/

utils/
```

---

# 7. Design System

Aqui entram:

* cores
* espaçamentos
* radius
* sombras
* tipografia
* ícones
* animações
* componentes

---

# 8. Navegação

Toda árvore.

```
Root

Auth

Tabs

Feed

Mapa

Registrar

Animais

Perdidos

Perfil

Configurações
```

---

# 9. Banco de Dados

TODAS as coleções.

Com diagramas.

```
users

↓

animals

↓

sightings

↓

comments

↓

lostReports

↓

adoptions
```

Cada campo documentado.

---

# 10. Regras de Negócio

Exemplo:

Registrar animal.

```
Usuário

↓

GPS

↓

Foto

↓

Busca próximos

↓

Existe?

↓

Sim

Novo avistamento

Não

Novo animal
```

---

# 11. Serviços

Separar tudo.

AnimalService

```
createAnimal()

updateAnimal()

searchNearby()

mergeAnimals()
```

UserService

AuthService

MapService

LostService

AdoptionService

NotificationService

---

# 12. Hooks

```
useAnimals()

useNearbyAnimals()

useLocation()

useCamera()

useNotifications()
```

---

# 13. Stores

```
AuthStore

AnimalStore

FeedStore

MapStore

SettingsStore
```

---

# 14. Componentes

Exemplo:

```
AnimalCard

AnimalAvatar

AnimalStatus

AnimalMapPin

AnimalGallery

SearchBar

PrimaryButton

BottomSheet
```

---

# 15. API Interna

Mesmo usando Firebase.

Documentar todos os métodos.

---

# 16. Firebase

Coleções

Indexes

Security Rules

Storage

Cloud Functions futuras

---

# 17. Offline

Como o app deve funcionar sem internet.

Cache

Fila

Sync

---

# 18. Performance

Lazy loading

Image cache

Virtualized List

Memo

Clusterização do mapa

---

# 19. Segurança

Rules

Permissões

Uploads

Validação

Sanitização

---

# 20. Escalabilidade

Como adicionar:

* IA
* Chat
* ONG
* Web
* Painel administrativo
* API REST
* Backend próprio

---

# 21. Roadmap Técnico

Sem datas.

Apenas ordem lógica.

```
Fundação

↓

Autenticação

↓

Mapa

↓

Animais

↓

Avistamentos

↓

Perdidos

↓

Adoção

↓

Notificações

↓

Comunidade

↓

IA
```

---

# 22. Prompt de Desenvolvimento (ESSENCIAL)

Esta é a parte que quase ninguém faz, mas fará enorme diferença no seu fluxo com ChatGPT e Claude.

Um capítulo dedicado a orientar as IAs:

* padrões obrigatórios de código;
* arquitetura a seguir;
* bibliotecas aprovadas;
* convenções de nomenclatura;
* estilo de componentes;
* estrutura de pastas;
* como escrever testes;
* quando criar hooks;
* quando criar services;
* como documentar funções;
* critérios para refatoração.

Esse capítulo transforma o documento em uma verdadeira "constituição" do projeto, garantindo que diferentes sessões do ChatGPT e Claude gerem código consistente.

## Minha recomendação

Pelo tamanho e pela ambição do projeto, eu não faria apenas um documento. Eu criaria uma **documentação técnica completa**, inspirada em projetos open source de grande porte, organizada em uma pasta `docs/` dentro do repositório. Por exemplo:

```text
docs/
├── 00-project-vision.md
├── 01-architecture.md
├── 02-tech-stack.md
├── 03-folder-structure.md
├── 04-coding-standards.md
├── 05-design-system.md
├── 06-navigation.md
├── 07-data-model.md
├── 08-business-rules.md
├── 09-services.md
├── 10-components.md
├── 11-firebase.md
├── 12-offline-first.md
├── 13-performance.md
├── 14-security.md
├── 15-ai-development-guide.md
├── ADR/
│   ├── 001-use-firebase.md
│   ├── 002-use-maplibre.md
│   └── 003-feature-first.md
└── prompts/
    ├── chatgpt-system-prompt.md
    ├── claude-system-prompt.md
    ├── feature-template.md
    └── bugfix-template.md
```

