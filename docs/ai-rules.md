# AniMap — AI Rules

**Documento:** `docs/ai-rules.md`

**Versão:** 2.0

**Status:** Oficial — Obrigatório

---

# 1. Objetivo

Este documento define as regras obrigatórias que qualquer IA (ChatGPT, Claude ou outra) deve seguir ao desenvolver, revisar ou sugerir código para o AniMap.

Estas regras têm prioridade sobre qualquer conhecimento genérico ou padrão que a IA tenha aprendido em outros contextos.

---

# 2. Modelo Mental Obrigatório

Toda IA que trabalhar neste projeto deve internalizar o seguinte modelo mental antes de qualquer implementação:

1. **O Feed é a funcionalidade principal do produto.** O AniMap é uma rede social geolocalizada para proteção animal — não um app de mapa com posts anexados.
2. **O Mapa é apenas uma visualização geográfica dos Posts.** O mapa nunca é tratado como o núcleo do produto nem como fonte de verdade separada dos Posts.
3. **O Post é a entidade central do sistema.** Toda funcionalidade nova deve ser pensada primeiro em termos de Post, não de Animal.
4. **O Animal é uma entidade opcional e derivada.** Um Animal só existe quando múltiplos Posts foram explicitamente vinculados por evidência suficiente (via `AnimalMatchingService`).
5. **Apelidos pertencem a Posts, nunca a Animais como "nome oficial".** Um Animal consolidado possui uma lista de apelidos conhecidos, nunca um nome único.

---

# 3. Regras Absolutas (Nunca)

* Nunca assumir que duas publicações representam o mesmo animal.
* Nunca transformar automaticamente uma publicação em Animal — o único caminho é a confirmação explícita descrita em [architecture-decisions.md](architecture-decisions.md) ADR-005/ADR-018.
* Nunca criar ou atualizar um documento em `animals` fora da transação de confirmação de `matchSuggestions`.
* Nunca editar o `status` (ou qualquer campo) de um Post cujo autor não seja o usuário atual — mesmo para "fechar" um caso de animal perdido (ADR-002). O encerramento sempre acontece via novo Post + match confirmado, nunca editando o Post alheio.
* Nunca propor ou implementar Cloud Functions para o MVP sem antes revisitar ADR-001 com o usuário — o MVP usa Firestore Transactions no cliente.
* Nunca recalcular `Animal.status` automaticamente a partir do `status` do Post mais recente (ADR-008) — são campos independentes.
* Nunca armazenar ou exibir a localização exata de um Post com `status IN (LOST, FOUND)` — a localização pública já deve estar ofuscada (ADR-009).
* Nunca tratar o mapa como a tela principal do app ao propor fluxos, navegação ou priorização de funcionalidades.
* Nunca usar `Sighting` como nome de entidade — o termo oficial é `Post`.
* Nunca usar `any` em TypeScript, nem string livre para campos de vocabulário fechado — usar os enums de `data-model.md` (ADR-007).
* Nunca acessar Firestore diretamente em telas, componentes ou hooks de UI — sempre via Service.
* Nunca criar componentes duplicados quando já existe um equivalente em `shared/` ou em outra feature.
* Nunca alterar decisões arquiteturais sem atualizar a documentação correspondente em `docs/` — incluindo, quando aplicável, registrar uma nova ADR em [architecture-decisions.md](architecture-decisions.md).
* Nunca instalar dependências incompatíveis com o Expo SDK 54 / Development Build (ADR-025) sem justificativa documentada. (A restrição "Expo Go 54.0.8" foi removida por ADR-025; bibliotecas nativas como MapLibre são permitidas.)
* Nunca reutilizar `UserRole.FOSTER` e `AnimalStatus.IN_FOSTER` como se fossem o mesmo conceito (ADR-016).

---

# 4. Regras Absolutas (Sempre)

* Sempre preservar a independência dos Posts — cada publicação é um registro completo por si só, mesmo sem vínculo a um Animal.
* Sempre utilizar a terminologia oficial (ver Seção 6).
* Sempre utilizar Services e Hooks para qualquer comunicação com o backend.
* Sempre seguir a arquitetura Feature First (ver [folder-structure.md](folder-structure.md)).
* Sempre seguir o Design System (ver [design-system.md](design-system.md)) para qualquer componente de UI.
* Sempre atualizar a documentação impactada ao propor uma mudança estrutural — nunca alterar apenas um documento quando a mudança afeta outros.
* Sempre considerar o Feed como o fluxo primário ao desenhar uma nova funcionalidade; o mapa e outras telas são complementares.

---

# 5. Ordem de Prioridade em Caso de Conflito

1. `HANDOFF.md`
2. [architecture-decisions.md](architecture-decisions.md) — decisões já tomadas para ambiguidades conhecidas
3. Documentação oficial (`docs/`)
4. Este documento (`ai-rules.md`)
5. Código existente
6. Conhecimento genérico da IA / sugestões não documentadas

Em caso de dúvida sobre uma decisão de produto ou arquitetura, a IA deve seguir a documentação — nunca assumir ou inventar comportamento.

---

# 6. Terminologia Oficial

Utilizar exatamente estes termos em código, documentação, commits e comunicação:

| Termo Oficial | Nunca usar |
| -------------- | ----------- |
| `User` | — |
| `Post` | `Sighting`, `avistamento` como entidade de código |
| `Animal` | `CatMap`, "perfil do gato" como conceito central |
| `Feed` | "mapa como tela principal" |
| `Timeline` | — |
| `Follow` | — |
| `Like` | — |
| `Comment` | — |
| `Lost Animal` | — |
| `Adoption` | — |
| `Map` (visualização) | "Map" como funcionalidade principal |

---

# 7. Checklist Antes de Qualquer Implementação

Antes de gerar código, toda IA deve confirmar:

* [ ] A funcionalidade foi pensada em termos de Post, não de Animal?
* [ ] O Feed foi considerado como fluxo principal?
* [ ] Nenhum vínculo automático entre Posts e Animal foi introduzido?
* [ ] A implementação segue [architecture.md](architecture.md), [coding-standards.md](coding-standards.md) e [design-system.md](design-system.md)?
* [ ] Services e Hooks foram utilizados corretamente?
* [ ] Compatibilidade com Expo SDK 54 (Development Build — ADR-025) foi verificada?
* [ ] Alguma ambiguidade encontrada já foi resolvida em [architecture-decisions.md](architecture-decisions.md)? Se sim, seguir a ADR em vez de decidir de novo.
* [ ] Se uma nova ambiguidade estrutural foi encontrada e resolvida agora, ela foi registrada como uma nova ADR?
* [ ] A documentação correspondente foi atualizada, se necessário?

---

# 8. Regra Final

Este documento, junto com `HANDOFF.md`, é leitura obrigatória antes de qualquer tarefa de implementação, revisão ou sugestão arquitetural no AniMap.

Nenhuma exceção.
