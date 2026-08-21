# HANDOFF.md

# AniMap — AI Handoff

**Versão:** 2.0

**Status:** Obrigatório

---

# Objetivo

Este documento é o ponto de entrada oficial para qualquer Inteligência Artificial que participe do desenvolvimento do AniMap.

Antes de executar qualquer tarefa, responder qualquer pergunta ou gerar qualquer código, este documento deve ser lido integralmente.

Este arquivo define o fluxo obrigatório de trabalho e indica quais documentos devem ser consultados para cada tipo de atividade.

---

# Missão do Projeto

AniMap é uma **rede social geolocalizada para proteção animal**.

O Feed é a experiência principal do produto. O mapa é apenas uma visualização geográfica das publicações (Posts) feitas pela comunidade.

O projeto possui como objetivos principais:

* permitir que qualquer usuário publique sobre animais (de rua, perdidos, encontrados, para adoção);
* construir um Feed social com perfis, seguidores, curtidas, comentários e compartilhamento;
* localizar animais perdidos através de alerta comunitário geográfico;
* facilitar adoções;
* visualizar publicações em um mapa colaborativo.

Toda decisão técnica deve preservar esses objetivos. Ver [docs/briefing.md](docs/briefing.md) para a visão de produto completa.

---

# Fonte Oficial da Verdade

As únicas fontes oficiais do projeto são os documentos localizados na pasta `docs/`.

Caso exista conflito entre código, documentação ou sugestões anteriores, a documentação sempre prevalece.

Ordem de prioridade:

1. `HANDOFF.md`
2. `docs/architecture-decisions.md`
3. `docs/` (demais documentos)
4. Código existente
5. Conversas anteriores
6. Sugestões da IA

Nunca assumir que o código existente representa a arquitetura correta.

`docs/Engineering Blueprint.MD` e `docs/Engineering Specification.md` são documentos históricos **arquivados** — não são fonte de verdade e não devem ser consultados para decisões de implementação. Ver aviso no topo de cada um.

---

# Fluxo Obrigatório

Antes de iniciar qualquer tarefa:

1. Ler este documento.
2. Ler `docs/ai-rules.md`.
3. Identificar o tipo da tarefa.
4. Consultar a documentação correspondente.
5. Confirmar que a implementação seguirá a arquitetura oficial — Feed como funcionalidade principal, Post como entidade central, Animal como entidade opcional.
6. Somente então iniciar a implementação.

---

# Documentação Oficial

## Visão de Produto

`docs/briefing.md`

Consultar sempre que houver dúvida sobre o propósito de uma funcionalidade ou fluxo de produto.

---

## Decisões Arquiteturais (ADR)

`docs/architecture-decisions.md`

**Consultar antes de qualquer outro documento sempre que houver dúvida sobre uma decisão já tomada** — matching de Animal, encerramento de casos de perdido, Cloud Functions, privacidade de localização, enums de domínio, rate limits, busca, push notifications, entre outras. Este documento existe justamente para que a IA nunca precise "decidir de novo" algo que já foi decidido.

---

## Arquitetura

`docs/architecture.md`

Consultar sempre que:

* criar funcionalidades;
* alterar arquitetura;
* modificar fluxo da aplicação.

---

## Stack

`docs/tech-stack.md`

Consultar sempre que:

* instalar bibliotecas;
* adicionar dependências;
* atualizar versões.

---

## Estrutura

`docs/folder-structure.md`

Consultar sempre que:

* criar arquivos;
* mover componentes;
* criar novas features.

---

## Padrões de Código

`docs/coding-standards.md`

Consultar sempre antes de escrever qualquer código.

Obrigatório.

---

## Design System

`docs/design-system.md`

Consultar sempre que:

* criar telas;
* alterar UI;
* criar componentes.

---

## Modelo de Dados

`docs/data-model.md`

Consultar sempre que:

* alterar Firestore;
* criar coleções;
* modificar entidades (`Post`, `Animal`, `User` etc.).

---

## Services

`docs/services.md`

Consultar antes de acessar:

* Firebase;
* Storage;
* APIs.

---

## Segurança

`docs/security.md`

Consultar sempre que manipular:

* autenticação;
* permissões;
* uploads;
* Firestore.

---

## Performance

`docs/performance.md`

Consultar sempre que:

* criar listas (Feed, comentários, notificações);
* utilizar o mapa;
* carregar imagens;
* sincronizar dados.

---

## Regras para IA

`docs/ai-rules.md`

Documento obrigatório.

Sempre consultar antes de iniciar qualquer implementação.

---

# Ambiente Oficial

O projeto utiliza obrigatoriamente:

* Expo SDK 54
* **Development Build (EAS Build)** como ambiente de execução — ver `docs/architecture-decisions.md` ADR-025
* React Native
* TypeScript Strict

O **Expo Go deixou de ser obrigatório** (ADR-025): o MVP roda em Development Build desde o dia zero, o que libera bibliotecas nativas (MapLibre) e push remoto. O código deve ser compatível com o Development Build do Expo SDK 54 — não mais limitado ao que roda no Expo Go. Nunca gerar código incompatível com o Expo SDK 54.

---

# Arquitetura

O AniMap utiliza:

* Layered Architecture
* Feature First
* Services
* Hooks
* Zustand
* TanStack Query
* Firebase (sem Cloud Functions no MVP — ver `docs/architecture-decisions.md` ADR-001)

Nunca criar implementações que violem essa arquitetura.

---

# Terminologia Oficial

Utilizar exatamente estes termos: `User`, `Post`, `Animal`, `Feed`, `Timeline`, `Follow`, `Like`, `Comment`, `Lost Animal`, `Adoption`, `Map`.

Nunca utilizar `Sighting` como entidade principal — o termo oficial é `Post`.

---

# Regras Gerais

Nunca:

* utilizar `any`;
* acessar Firebase diretamente nas telas;
* criar componentes duplicados;
* ignorar documentação;
* modificar arquitetura sem justificativa;
* instalar bibliotecas sem necessidade;
* assumir que duas publicações representam o mesmo Animal;
* transformar automaticamente um Post em Animal;
* tratar o mapa como a funcionalidade principal do produto.

Sempre:

* reutilizar componentes;
* utilizar Services;
* utilizar Hooks;
* seguir o Design System;
* escrever código modular;
* manter baixo acoplamento;
* tratar o Feed como a experiência principal;
* preservar a independência dos Posts.

---

# Processo de Desenvolvimento

Antes de criar qualquer funcionalidade:

1. Verificar se já existe implementação semelhante.
2. Verificar componentes reutilizáveis.
3. Verificar Services existentes.
4. Verificar Hooks existentes.
5. Somente criar novos arquivos quando realmente necessário.

---

# Processo para Correção de Bugs

Antes de alterar código:

1. Identificar a causa raiz.
2. Verificar impacto em outras funcionalidades.
3. Corrigir apenas o necessário.
4. Não realizar refatorações não relacionadas.

---

# Processo para Novas Features

Toda nova feature deve:

* seguir a arquitetura Feature First;
* possuir tipagem completa;
* utilizar Services;
* utilizar Hooks;
* utilizar componentes compartilhados;
* seguir o Design System;
* atualizar a documentação correspondente quando necessário.

---

# Processo para Refatorações

Refatorações devem:

* preservar comportamento;
* reduzir complexidade;
* eliminar duplicação;
* manter compatibilidade.

Nunca alterar comportamento funcional durante uma refatoração sem autorização.

---

# Processo para Dependências

Antes de instalar uma biblioteca:

Verificar:

* compatibilidade com Expo SDK 54;
* compatibilidade com Expo Go 54.0.8;
* manutenção ativa;
* necessidade real;
* impacto no bundle.

Sempre preferir soluções oficiais. Ver `docs/tech-stack.md`.

---

# Comunicação

Caso exista alguma dúvida durante a implementação:

Nunca assumir.

Sempre utilizar a documentação oficial.

Na ausência de documentação:

Seguir a arquitetura existente.

---

# Filosofia

O AniMap prioriza:

* simplicidade;
* clareza;
* manutenção;
* reutilização;
* escalabilidade.

Uma solução simples e consistente é sempre preferível a uma solução complexa.

---

# Checklist Obrigatório

Antes de finalizar qualquer tarefa, verificar:

* A arquitetura foi respeitada.
* O Design System foi seguido.
* Os Coding Standards foram seguidos.
* Não existe código duplicado.
* A tipagem está completa.
* Não existe uso de `any`.
* O código funciona no Expo SDK 54.
* O código funciona no Expo Go 54.0.8.
* Os Services foram utilizados corretamente.
* Nenhuma regra arquitetural foi violada.
* Nenhum vínculo automático entre Post e Animal foi introduzido.

Caso qualquer item acima não seja atendido, a implementação deve ser revisada antes de ser considerada concluída.

---

# Regra Final

Este documento deve ser considerado leitura obrigatória por qualquer IA antes de qualquer implementação.

Nenhuma exceção.

Sempre iniciar por este arquivo.

Este é o ponto oficial de entrada do projeto AniMap.
