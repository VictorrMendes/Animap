# AniMap — Design System

**Versão:** 2.0
**Status:** Oficial
**Documento:** `docs/design-system.md`

---

# 1. Objetivo

Este documento define toda a identidade visual do AniMap.

Todos os componentes, telas, layouts e novas funcionalidades deverão seguir rigorosamente este Design System.

Nenhum componente poderá criar sua própria identidade visual.

O Design System existe para garantir:

* consistência visual;
* acessibilidade;
* reutilização de componentes;
* facilidade de manutenção;
* geração consistente de código por IA (ChatGPT e Claude).

---

# 2. Princípios de Design

Toda interface do AniMap deve transmitir:

* acolhimento;
* simplicidade;
* confiança;
* rapidez;
* comunidade;
* natureza.

O aplicativo deve ser leve visualmente.

O Feed é a experiência principal — as fotografias e o conteúdo publicado pela comunidade sempre têm prioridade sobre elementos decorativos.

---

# 3. Estilo Visual

O AniMap utiliza um design moderno inspirado em:

* Instagram (feed, cards de publicação, interações sociais)
* Material Design 3
* Apple Human Interface Guidelines
* Google Maps
* Pokémon GO (somente na simplicidade do mapa)

Evitar:

* excesso de sombras;
* gradientes exagerados;
* skeuomorphism;
* glassmorphism intenso;
* neomorphism.

---

# 4. Paleta de Cores

## Primárias

| Nome          | Hex     | Uso               |
| ------------- | ------- | ----------------- |
| Primary       | #2E7D32 | Botões principais |
| Primary Light | #66BB6A | Destaques         |
| Primary Dark  | #1B5E20 | Estados ativos    |

---

## Secundárias

| Nome   | Hex     |
| ------ | ------- |
| Blue   | #42A5F5 |
| Purple | #7E57C2 |
| Amber  | #FFB300 |

---

## Neutras

| Nome       | Hex     |
| ---------- | ------- |
| Background | #F7F7F5 |
| Surface    | #FFFFFF |
| Border     | #E5E7EB |
| Divider    | #ECECEC |

---

## Texto

| Nome      | Hex     |
| --------- | ------- |
| Primary   | #1F2937 |
| Secondary | #6B7280 |
| Disabled  | #9CA3AF |
| Inverse   | #FFFFFF |

---

## Estados

| Estado  | Cor     |
| ------- | ------- |
| Success | #4CAF50 |
| Warning | #FB8C00 |
| Error   | #E53935 |
| Info    | #2196F3 |

---

## Status de Post / Animal

Cores exatas (tokens oficiais — nunca escolher "um verde" ou "um vermelho" por conta própria):

| Status         | Enum                                   | Token/Hex |
| -------------- | -------------------------------------- | --------- |
| Animal de Rua  | `PostStatus.STREET` / `AnimalStatus.STREET` | `#2E7D32` (Primary) |
| Perdido        | `LOST`                                 | `#E53935` (Error) |
| Encontrado     | `FOUND`                                | `#42A5F5` (Blue) |
| Adoção         | `ADOPTION` / `AVAILABLE_FOR_ADOPTION`  | `#7E57C2` (Purple) |
| Lar Temporário | `AnimalStatus.IN_FOSTER`               | `#FFB300` (Amber) |
| Adotado        | `AnimalStatus.ADOPTED`                 | `#9CA3AF` (Text Disabled) |

---

# 5. Tipografia

Fonte oficial:

**Inter**

Não utilizar nenhuma outra fonte.

---

## Escala

| Estilo  | Tamanho | Peso     |
| ------- | ------- | -------- |
| Display | 40      | Bold     |
| H1      | 32      | Bold     |
| H2      | 24      | SemiBold |
| H3      | 20      | SemiBold |
| H4      | 18      | Medium   |
| Body    | 16      | Regular  |
| Small   | 14      | Regular  |
| Caption | 12      | Regular  |

---

# 6. Grid

Utilizar múltiplos de 8.

Escala oficial:

4, 8, 16, 24, 32, 40, 48, 64

Nunca utilizar valores aleatórios.

---

# 7. Border Radius

| Elemento     | Radius |
| ------------ | ------ |
| Chips        | 999    |
| Botões       | 16     |
| Inputs       | 14     |
| Cards        | 20     |
| Bottom Sheet | 28     |
| Dialog       | 24     |

---

# 8. Sombras

Sombras discretas.

Níveis: Elevation 1, Elevation 2, Elevation 3.

Nunca utilizar sombras pesadas.

---

# 9. Ícones

Biblioteca oficial:

Material Symbols Rounded

Tamanhos: 20, 24, 28, 32.

Sempre utilizar a versão Rounded.

---

# 10. Botões

## Primary Button

Cor: Primary • Altura: 52px • Radius: 16 • Largura: 100%

## Secondary Button

Borda verde • Fundo transparente

## Icon Button

Circular • 48x48

## Floating Action Button

56x56 • Cor Primary • Ícone branco (usado para "Registrar novo Post")

---

# 11. Inputs

Altura: 52 • Radius: 14 • Placeholder cinza • Sempre possuir label • Mensagens de erro em vermelho.

---

# 12. Cards

Todos os cards seguem o mesmo padrão base.

Estrutura genérica:

Imagem → Título → Subtítulo → Informações → Ações

Radius: 20 • Padding: 16

Cards específicos de Post/Feed seguem a estrutura detalhada na Seção 15.

---

# 13. Chips

Utilizados para: espécie, porte, sexo, status, comportamento.

Altura: 32px • Radius: 999px

---

# 14. Avatares

Sempre circulares.

Tamanhos: 32, 40, 48, 64, 96.

Existem dois tipos de avatar no sistema: `UserAvatar` (foto do usuário) e `AnimalAvatar` (foto de destaque de um Animal consolidado, quando existir). Ver Seção 24.

---

# 15. Componentes do Feed e de Publicações (Post)

O Feed é a experiência principal do produto — estes são os componentes mais usados no app.

## PostCard / FeedCard

Estrutura oficial (de cima para baixo):

1. `PostHeader` — avatar do autor, nome, tempo relativo ("há 2h"), `LocationBadge`.
2. Foto(s) do Post — usar `ImageCarousel` quando houver mais de uma foto.
3. `SpeciesChip` + `StatusBadge` sobrepostos ou logo abaixo da imagem.
4. `PostFooter` — `LikeButton`, botão de comentário, `ShareButton`, botão de salvar.
5. Legenda (caption) com nome do autor em destaque, seguido do texto.
6. Prévia dos comentários mais recentes + link "ver todos os comentários".

`PostCard` é usado dentro do Feed; variações reduzidas do mesmo componente podem ser usadas no perfil (grid) e no detalhe do Post.

## PostHeader

Avatar (32–40px) + nome + `LocationBadge` + menu de opções (⋯).

## PostFooter

Linha de ações: `LikeButton`, ícone de comentário (com contador), `ShareButton`, botão de salvar (alinhado à direita).

## CommentCard

Avatar pequeno (32px) do autor do comentário + nome + texto + tempo relativo + `LikeButton` compacto.

## ImageCarousel

Usado quando um Post possui múltiplas fotos. Indicadores de página (dots) sobre a imagem. Gesto de swipe horizontal.

## LocationBadge

Chip discreto com ícone de localização + nome do bairro/cidade do Post.

## SpeciesChip

Chip com ícone da espécie. Usa a paleta neutra, nunca a cor de status.

Mapa oficial de ícones — cobre **todos** os valores do enum `Species` (data-model.md §3), nunca inventar ícone fora desta tabela:

| Species | Ícone | Species | Ícone |
| ------- | ----- | ------- | ----- |
| DOG | 🐶 | CAT | 🐱 |
| BIRD | 🐦 | RABBIT | 🐰 |
| HORSE | 🐴 | COW | 🐮 |
| GOAT | 🐐 | SHEEP | 🐑 |
| PIG | 🐷 | TURTLE | 🐢 |
| REPTILE | 🦎 | FISH | 🐟 |
| OTHER | 🐾 (fallback genérico) | | |

## StatusBadge

Badge colorido conforme a tabela de Status de Post/Animal (Seção 4). Único elemento que usa a cor semântica do status.

## AnimalTimeline

Lista vertical cronológica de eventos (Posts + atualizações), usada na tela de Animal consolidado. Cada item exibe ícone do tipo de evento, descrição curta e data.

---

# 16. Componentes Sociais

## LikeButton

Ícone de coração. Estado padrão: contorno. Estado "Curtido": preenchido em vermelho/rosa, com pequena animação de escala ao ser ativado (double-tap na imagem também aciona este estado).

## ShareButton

Ícone de compartilhar. Abre o `Share` nativo do sistema.

## FollowButton

Botão pequeno com dois estados:

* **Seguir** — fundo Primary, texto branco.
* **Seguindo** — fundo transparente, borda cinza, texto cinza escuro.

## UserAvatar

Avatar circular do usuário. Pode exibir um selo de verificação (ONG, clínica, lar temporário) no canto inferior direito.

## AnimalAvatar

Avatar circular usado no perfil consolidado de um Animal, geralmente derivado da foto de um dos Posts vinculados.

## MatchSuggestionCard

Componente que implementa o fluxo de confirmação de match definido em [architecture-decisions.md](architecture-decisions.md) (ADR-005, ADR-010). Estrutura:

```text
Foto do Post A     Foto do Post B
        "É o mesmo animal?"
   [Sim]    [Não]    [Não sei]
```

Acessado a partir de uma notificação de sugestão de match. A leitura do documento `matchSuggestions` é restrita a `proposedBy` e `caseOwnerId` (ver `security.md`) — portanto o card só existe para esses dois usuários: o `caseOwnerId` vê os botões de ação; o `proposedBy` vê o card em modo somente leitura ("aguardando resposta do dono do caso"). Nenhum outro usuário acessa a sugestão, nem por link direto.

* **Sim** → fecha o card com uma confirmação visual e o Post some da lista de sugestões pendentes.
* **Não** → fecha o card sem gerar novo vínculo.
* **Não sei** → mantém o card na lista de pendências, reordenado para o fim.

---

# 17. Mapa

Mapa utilizando `react-native-maps` + tiles OpenStreetMap/OpenFreeMap no MVP (ADR-024 — MapLibre somente na Fase 2, com Development Build). Atribuição OSM visível é obrigatória.

Visual minimalista, poucos labels, poucas cores.

O mapa exibe **Posts**, não Animais — nunca deve competir visualmente com o conteúdo publicado pela comunidade.

Marcadores de Posts com localização aproximada (`status IN (LOST, FOUND)`, ver ADR-009) devem exibir um pequeno indicador visual de "localização aproximada" (ex.: um anel/halo ao redor do marcador ou um ícone de raio) para deixar claro ao usuário que aquele pino não representa o ponto exato.

---

# 18. Marcadores

Cada espécie utiliza um ícone diferente (🐶 🐱 🐦 🐰 🐢). A cor do marcador representa o `StatusBadge` do Post. Marcadores próximos são agrupados em clusters (ver [performance.md](performance.md)).

A thumbnail do marcador é sempre a primeira foto do Post (`photos[0]`) — seleção manual de "foto de capa" fica para uma fase futura (ADR-015).

---

# 19. Bottom Sheets

Todas as ações rápidas devem utilizar Bottom Sheet.

Radius: 28 • Backdrop escurecido.

---

# 20. Animações

Rápidas. Duração: 200–300ms, máximo 400ms. Evitar animações longas.

Animação específica: ao curtir (tap no `LikeButton` ou duplo toque na imagem), o coração deve ter uma pequena animação de "pop" (escala 1 → 1.3 → 1).

---

# 21. Feedback

Toda ação importante deve possuir feedback: Toast, Snackbar, Loading, Skeleton, Pull to Refresh, Progress Indicator.

O Feed deve sempre exibir Skeleton de `PostCard` durante o carregamento inicial, nunca uma tela em branco.

---

# 22. Estados Visuais Sociais

Todo componente interativo deve refletir visualmente o estado atual do usuário em relação ao conteúdo:

| Estado      | Onde aparece            | Indicação visual |
| ----------- | ------------------------ | ----------------- |
| Curtido     | `LikeButton`              | Coração preenchido, cor de destaque |
| Salvo       | Botão de salvar no `PostFooter` | Ícone de marcador preenchido |
| Seguindo    | `FollowButton`             | Estado "Seguindo" (contorno) em vez de "Seguir" (preenchido) |
| Perdido     | `StatusBadge`, marcador do mapa | Cor de status "Perdido" (vermelho) |
| Adoção      | `StatusBadge`, marcador do mapa | Cor de status "Adoção" (roxo) |
| Encontrado  | `StatusBadge`, marcador do mapa | Cor de status "Encontrado" (azul) |

Esses estados nunca devem ser inferidos apenas por texto — sempre reforçados por cor e ícone, respeitando a paleta da Seção 4.

---

# 23. Tema Escuro

O AniMap deverá possuir suporte nativo ao Dark Mode.

Todos os componentes devem possuir versões para Light Theme e Dark Theme.

Não utilizar cores fixas diretamente nos componentes. Sempre utilizar tokens.

---

# 24. Acessibilidade

Obrigatório: contraste WCAG AA, suporte ao leitor de tela, áreas de toque mínimas de 48x48, textos escaláveis, navegação por teclado quando aplicável.

---

# 25. Responsividade

O aplicativo deve funcionar corretamente em smartphones pequenos, smartphones grandes e tablets (layout adaptado futuramente).

Nunca utilizar tamanhos fixos para largura.

---

# 26. Componentes Compartilhados

Todos os componentes reutilizáveis devem estar em `src/shared/components/`.

Componentes base:

* Button
* Card
* Input
* SearchBar
* Avatar
* Badge
* Chip
* EmptyState
* Loading
* Modal
* BottomSheet
* ImageCarousel
* MapControls

Componentes de Feed e Post:

* FeedCard
* PostCard
* PostHeader
* PostFooter
* CommentCard
* SpeciesChip
* StatusBadge
* LocationBadge

Componentes sociais:

* LikeButton
* ShareButton
* FollowButton
* UserAvatar
* AnimalAvatar
* MatchSuggestionCard

Componentes de Animal:

* AnimalTimeline

---

# 27. Tokens

Nenhum componente poderá utilizar valores fixos de cor, fonte, radius, espaçamento ou tamanho.

Todos os valores deverão ser consumidos através dos tokens definidos pelo tema.

---

# 28. Regras para ChatGPT e Claude

Toda interface gerada pelas IAs deverá:

* utilizar exclusivamente componentes compartilhados listados na Seção 26;
* reutilizar estilos existentes;
* respeitar este Design System;
* não criar componentes duplicados (ex.: nunca criar um novo botão de curtir fora de `LikeButton`);
* utilizar os tokens do tema;
* manter consistência visual entre todas as telas;
* priorizar simplicidade e legibilidade;
* manter a experiência centrada no Feed e nas publicações da comunidade, não apenas no mapa.

Este documento é a referência oficial para qualquer implementação de interface do AniMap.
