> **⚠️ DOCUMENTO ARQUIVADO — SUPERADO A PARTIR DA v2.0 DA DOCUMENTAÇÃO**
>
> Este documento é um rascunho histórico de planejamento e **não é mais fonte de verdade**. Ele antecede a mudança de produto para "rede social geolocalizada" (Feed como funcionalidade principal, `Post` como entidade central, `Animal` como entidade opcional) e ainda usa terminologia obsoleta (`Sighting`, animal como entidade central).
>
> Para qualquer implementação, consultar exclusivamente os documentos oficiais listados em [`HANDOFF.md`](../HANDOFF.md):
> [architecture.md](architecture.md) · [tech-stack.md](tech-stack.md) · [folder-structure.md](folder-structure.md) · [coding-standards.md](coding-standards.md) · [design-system.md](design-system.md) · [data-model.md](data-model.md) · [services.md](services.md) · [security.md](security.md) · [performance.md](performance.md) · [ai-rules.md](ai-rules.md)
>
> Este arquivo é mantido apenas como registro histórico da evolução do planejamento técnico.

---

Perfeito. Abaixo está um Engineering Blueprint completo para o AniMap, já estruturado para servir como fonte única de verdade para desenvolvimento com ChatGPT + Claude.

Este documento foca em arquitetura, stack, padrões, estrutura e regras de implementação, sem cronogramas ou estimativas.

### AniMap — Engineering Blueprint

Versão 1.0Status: Planejamento TécnicoFonte única de verdade do projeto

### 1. Visão do Projeto

AniMap é uma plataforma colaborativa para registrar, localizar, acompanhar e facilitar a adoção de animais, permitindo que qualquer usuário contribua com informações através de fotos, localização geográfica e histórico de avistamentos.

Objetivo principal

Criar um mapa colaborativo de animais de rua, perdidos, encontrados e disponíveis para adoção.

### 2. Escopo do MVP

Funcionalidades incluídas

* Autenticação

* Registro de animais

* Avistamentos

* Mapa interativo

* Feed de registros

* Favoritos

* Animais perdidos

* Adoção

* Perfil do usuário

### 3. Restrições Técnicas (Obrigatórias)

Regras obrigatórias do projeto

| Item            | Versão                |
| --------------- | --------------------- |
| Expo SDK        | 54                    |
| Expo Go         | 54.0.8                |
| React Native    | Compatível com SDK 54 |
| Node.js         | LTS compatível        |
| Package Manager | npm                   |

Regras adicionais

* O app deve funcionar integralmente no Expo Go 54.0.8.

* Não utilizar bibliotecas que exijam Bare Workflow durante o MVP.

* Sempre instalar dependências Expo com `npx expo install`.

* TypeScript strict mode obrigatório.

### 4. Stack Tecnológica

| Camada          | Tecnologia                  |
| --------------- | --------------------------- |
| Mobile          | React Native                |
| Framework       | Expo SDK 54                 |
| Linguagem       | TypeScript                  |
| UI              | NativeWind + Tailwind CSS   |
| Navegação       | Expo Router                 |
| Estado Global   | Zustand                     |
| Cache e Queries | TanStack Query              |
| Formulários     | React Hook Form             |
| Validação       | Zod                         |
| Backend         | Firebase                    |
| Banco           | Cloud Firestore             |
| Storage         | Firebase Storage            |
| Auth            | Firebase Authentication     |
| Mapa            | MapLibre React Native       |
| Tiles           | OpenStreetMap / OpenFreeMap |
| Localização     | Expo Location               |
| Câmera          | Expo Camera                 |
| Galeria         | Expo Image Picker           |
| Notificações    | Expo Notifications          |
| Datas           | date-fns                    |

### 5. Arquitetura Geral

Arquitetura em camadas

Presentation Layer

Application Layer

Domain Layer

Infrastructure Layer

Firebase + OpenStreetMap

### 6. Estrutura do Projeto

Estrutura Feature First

src/

features/

animals/

auth/

sightings/

lost/

adoption/

map/

profile/

shared/

components/

hooks/

services/

theme/

utils/

constants/

types/

assets/

### 7. Design System

### Cores

| Nome       | Hex     |
| ---------- | ------- |
| Primary    | #2E7D32 |
| Mint       | #66BB6A |
| Blue       | #42A5F5 |
| Purple     | #7E57C2 |
| Amber      | #FFB300 |
| Background | #F7F7F5 |
| Surface    | #FFFFFF |
| Text       | #1F2937 |

### Tipografia

| Estilo  | Tamanho |
| ------- | ------- |
| H1      | 32      |
| H2      | 24      |
| H3      | 20      |
| Body    | 16      |
| Caption | 12      |

### Espaçamento

Escala: 4, 8, 16, 24, 32, 40, 48, 64

### 8. Navegação

Estrutura de navegação

Splash

Auth

Bottom Tabs

Feed

Mapa

Registrar

Adoção

Perdidos

Perfil

### 9. Modelo de Dados (Firestore)

### animals

Coleção principal

id

species

nickname

breed

size

sex

estimatedAge

status

photos[]

lastLocation

createdBy

createdAt

### sightings

Avistamentos

id

animalId

userId

location

photo

notes

createdAt

### lostReports

Animais perdidos

id

animalId

ownerId

lastSeenLocation

lastSeenDate

contactPhone

status

createdAt

### 10. Fluxo Principal

Registro de animal

Usuário encontra um animal

Registrar

Foto + GPS automático

Buscar animais próximos

Existe?

Sim

Novo avistamento

Não

Novo cadastro

Publicar

Mapa + Feed

### 11. Serviços

| Serviço             | Responsabilidade   |
| ------------------- | ------------------ |
| AuthService         | Login e sessão     |
| AnimalService       | CRUD de animais    |
| SightingService     | Avistamentos       |
| LostService         | Animais perdidos   |
| AdoptionService     | Adoção             |
| MapService          | Geoqueries         |
| NotificationService | Push notifications |

### 12. Hooks

Hooks principais

useAuth()

useAnimals()

useNearbyAnimals()

useSightings()

useLostReports()

useLocation()

useCamera()

useNotifications()

### 13. Segurança

Diretrizes de segurança

* Firebase Auth obrigatório.

* Firestore Rules restritivas.

* Upload apenas autenticado.

* Limite de tamanho das imagens.

* Validação com Zod.

* Sanitização de texto.

### 14. Performance

Otimizações obrigatórias

* FlashList para listas.

* Lazy loading.

* Cache de imagens.

* Memoização.

* Clusterização do mapa.

* Paginação do feed.

### 15. Diretrizes para ChatGPT e Claude

### Regras obrigatórias de desenvolvimento

* Não usar `any`.

* Reutilizar componentes existentes.

* Não acessar Firestore diretamente nas telas.

* Usar Services + Hooks.

* Manter arquitetura Feature First.

* Atualizar documentação ao criar funcionalidades.

* Garantir compatibilidade com Expo Go 54.0.8.

### 16. Estrutura da Documentação

Pasta docs/

docs/

01-architecture.md

02-tech-stack.md

03-folder-structure.md

04-coding-standards.md

05-design-system.md

06-data-model.md

07-services.md

08-security.md

09-performance.md

10-ai-rules.md

### Resultado

Este blueprint define a arquitetura oficial do AniMap.

Qualquer código gerado por ChatGPT ou Claude deve seguir rigorosamente estas especificações.
