# AniMap — Tech Stack

**Documento:** `docs/tech-stack.md`

**Versão:** 1.0

**Status:** Oficial

---

# 1. Objetivo

Este documento define a stack tecnológica oficial do AniMap, incluindo as bibliotecas necessárias para suportar a rede social (Feed, Posts, seguidores, curtidas, comentários, notificações) além do mapa e da adoção/animais perdidos.

Nenhuma dependência deve ser adicionada ao projeto sem antes ser documentada aqui.

---

# 2. Restrições Obrigatórias

| Item            | Versão                |
| --------------- | --------------------- |
| Expo SDK        | 54                    |
| Ambiente        | **Development Build (EAS Build)** — ADR-025 |
| React Native    | Compatível com SDK 54 |
| Node.js         | LTS compatível        |
| Package Manager | npm                   |

Regras adicionais:

* O app roda em **Development Build** desde o dia zero (ADR-025) — o Expo Go **não** é mais o ambiente-alvo. Bibliotecas nativas (ex.: MapLibre) são permitidas, desde que compatíveis com o Expo SDK 54.
* Configurar o perfil `development` em `eas.json` e distribuir o Dev Build para testar em device.
* Sempre instalar dependências com `npx expo install <pacote>` para garantir a versão compatível com o SDK instalado.
* TypeScript strict mode obrigatório.
* Antes de adicionar qualquer biblioteca nova, verificar compatibilidade com Expo SDK 54 (changelog oficial do Expo e `expo doctor`). A restrição anterior "compatível com Expo Go 54.0.8" foi removida por ADR-025.

---

# 3. Stack Principal

| Camada          | Tecnologia                  |
| --------------- | ---------------------------- |
| Mobile          | React Native                |
| Framework       | Expo SDK 54                 |
| Linguagem       | TypeScript (strict)         |
| UI              | NativeWind + Tailwind CSS   |
| Navegação       | Expo Router                 |
| Estado Global   | Zustand                     |
| Cache / Queries | TanStack Query              |
| Formulários     | React Hook Form              |
| Validação       | Zod                          |
| Backend         | Firebase                     |
| Banco           | Cloud Firestore              |
| Storage (imagens) | Cloudinary (upload unsigned via preset) |
| Auth            | Firebase Authentication       |
| Mapa            | **MapLibre React Native** (ADR-025 — Dev Build desde o MVP; supersede o `react-native-maps` paliativo do ADR-024) |
| Tiles           | CARTO basemaps (dados OSM, sem API key — o tile server público do OSM proíbe apps/retorna 403) |
| Localização     | Expo Location                 |
| Câmera          | Expo Camera                   |
| Galeria         | Expo Image Picker             |
| Notificações    | Expo Notifications             |
| Datas           | date-fns                      |

---

# 4. Dependências para Funcionalidades Sociais

Adicionadas para suportar Feed, Posts, curtidas, comentários, seguidores e notificações.

| Necessidade                                   | Biblioteca                    | Motivo |
| ---------------------------------------------- | ------------------------------ | ------ |
| Geohash para geoqueries de proximidade (Mapa, Matching) | `geofire-common`      | Biblioteca oficial para gerar/consultar geohash (precisão de 9 caracteres — ver [architecture-decisions.md](architecture-decisions.md) ADR-014). Pure JS. |
| Lista de alta performance (Feed, comentários)  | `@shopify/flash-list`          | Substitui `FlatList` em listas longas com melhor performance de renderização e reciclagem de células. Compatível com Expo Go. |
| Exibição e cache de imagens (fotos de Posts, avatares) | `expo-image`             | Cache de disco/memória nativo, placeholders, transições suaves. Substitui `Image` padrão do React Native. Compatível com Expo Go. |
| Compressão/redimensionamento de fotos antes do upload | `expo-image-manipulator`  | Reduz o tamanho das fotos enviadas pelo usuário antes do upload ao Storage. Já faz parte do ecossistema Expo. |
| Feedback tátil (curtir, seguir)                | `expo-haptics`                  | Feedback tátil leve em ações rápidas (curtir com duplo toque, seguir). Compatível com Expo Go. |
| Compartilhar publicação                        | API `Share` do React Native (`react-native`) | Já incluída no React Native, sem necessidade de dependência extra. Usada pelo `ShareButton`. |
| Animações (curtir, transições de card)         | `react-native-reanimated`      | Já incluída por padrão no Expo Go. Usada para animações do coração ao curtir e transições de UI. |
| Gestos (duplo toque, swipe em comentários, carrossel de imagens) | `react-native-gesture-handler` | Já incluída por padrão no Expo Go. |
| Carrossel de imagens em um Post com múltiplas fotos | Componente próprio sobre `FlatList`/`Reanimated` | Evita adicionar biblioteca externa de carrossel; reaproveita libs já presentes na stack. |
| Fonte oficial Inter (Design System §5) | `@expo-google-fonts/inter` + `expo-font` | Carregamento da única fonte permitida pelo Design System. Compatível com Expo Go. |
| Ícones Material Symbols Rounded (Design System §9) | Arquivo de fonte estático em `assets/fonts/` carregado via `expo-font` | `@expo/vector-icons` não inclui Material Symbols (apenas Material Icons antigos); o Design System exige a versão Rounded — bundle do arquivo `.ttf` oficial resolve sem dependência nativa. |
| Mapa (MVP) | **MapLibre React Native** + tiles OSM | Alvo original; viável desde o MVP porque o projeto usa Development Build (ADR-025). Atribuição OSM obrigatória na UI. |
| Imagens (upload/CDN) | **Cloudinary** (`StorageService`) | Upload + transformação/otimização (thumbnails, compressão on-the-fly). Preset restrito + pasta por `userId`. Substitui Firebase Storage para imagens (ADR-026). |

Com Development Build (ADR-025), bibliotecas nativas como MapLibre são permitidas — a antiga restrição "funcionar no Expo Go" não se aplica mais.

---

# 5. Backend — Sem Cloud Functions no MVP (ADR-001)

O MVP **não utiliza Firebase Cloud Functions**. Toda consistência multi-documento (contadores, `animalId`, notificações) é feita via Firestore Transaction no cliente, validada por Security Rules. Ver [architecture-decisions.md](architecture-decisions.md) ADR-001 para a decisão completa e seus trade-offs.

Isso significa que o projeto **não exige o plano Blaze** do Firebase durante o MVP — o plano Spark (gratuito) é suficiente.

Cloud Functions são reservadas para Fase 2/3: moderação, matching automático por IA, agregações pesadas e notificações mais sofisticadas.

---

# 6. Busca — Fase 2 (ADR-011)

No MVP, a busca usa apenas queries diretas do Firestore (ver `services.md` → `SearchService`). Nenhuma dependência de busca é necessária agora.

Quando a Fase 2 justificar busca full-text (apelido, raça, bairro, tags), a biblioteca escolhida é **Typesense** (self-hosted, open source) — não Algolia, para evitar custo recorrente por operação. Esta é uma decisão já tomada para quando chegar a hora, não uma pendência em aberto.

---

# 7. Observação Importante — Notificações Push

> **Atualização (ADR-025):** com o projeto rodando em **Development Build desde o dia zero**, o push remoto (`expo-notifications` + FCM) **passa a ser viável no MVP** — a limitação abaixo era específica do Expo Go, que não é mais o ambiente-alvo. O fan-out amplo do alerta comunitário (`LOST_ALERT`) continua dependente de Cloud Functions (Fase 2, ADR-001/021); a derivação local do alerta segue como mecanismo base.

Contexto histórico: desde a mudança de política do Expo (a partir do SDK 53), o **Expo Go no Android não suportava notificações push remotas** — apenas notificações locais funcionavam no Expo Go.

Implicações para o AniMap:

* Notificações **in-app** (curtida, comentário, novo seguidor, animal perdido próximo) devem ser implementadas via listener do Firestore (`NotificationService` + coleção `notifications`), funcionando normalmente no Expo Go, em qualquer plataforma.
* Notificações **push** (fora do app) exigem um Development Build (EAS Build) para funcionar no Android. Isso não bloqueia o MVP: o sino de notificações dentro do Feed cobre o caso de uso principal.
* Esta restrição deve ser reavaliada antes de qualquer entrega que dependa de push notification no Android.

---

# 8. Verificação de Compatibilidade

Antes de instalar qualquer dependência:

1. Rodar `npx expo install <pacote>` (nunca `npm install` direto, para evitar versões incompatíveis com o SDK).
2. Rodar `npx expo-doctor` para validar a árvore de dependências.
3. Confirmar que o pacote não exige `expo-dev-client` ou Bare Workflow.
4. Documentar a nova dependência nesta tabela antes do merge.

---

# 9. Regras para ChatGPT e Claude

* Nunca sugerir bibliotecas incompatíveis com o Expo SDK 54 (Development Build — ADR-025).
* Sempre preferir bibliotecas já presentes nesta stack antes de propor uma nova.
* Nunca instalar dependências de push notification nativas fora do `expo-notifications`.
* Sempre justificar tecnicamente qualquer nova dependência antes de adicioná-la a este documento.
