# AniMap — Briefing de Produto

**Documento:** `docs/briefing.md`

**Versão:** 2.0

**Status:** Oficial

---

# Visão do Produto

AniMap é uma **rede social geolocalizada para proteção animal**.

O mapa é apenas uma forma de visualizar as publicações feitas pela comunidade — o centro da experiência é o **Feed social**, onde qualquer pessoa pode publicar sobre animais de rua, animais perdidos, animais encontrados e oportunidades de adoção.

Inspirações de produto:

* **Instagram** — feed, perfis, curtidas, comentários, seguidores;
* **Pokémon GO** — exploração geolocalizada através do mapa;
* **iNaturalist** — registros geolocalizados feitos pela comunidade.

---

# Missão

Conectar pessoas e animais, facilitando resgates, reencontros e adoções através de uma comunidade colaborativa organizada em torno de um Feed social.

---

# Problemas Resolvidos

* animais perdidos divulgados de forma fragmentada em grupos de WhatsApp, Facebook e Instagram;
* dificuldade em localizar animais de rua conhecidos da região;
* falta de histórico de publicações sobre um mesmo animal;
* dificuldade para encontrar animais disponíveis para adoção;
* informações descentralizadas entre diversos grupos;
* ausência de uma plataforma pública e colaborativa, com feed social e mapa integrados.

---

# Os Quatro Pilares do Produto

Ver detalhamento técnico completo em [architecture.md](architecture.md). Resumo:

## 1. Rede Social

Usuários têm perfil próprio, publicam, seguem, curtem, comentam, salvam e compartilham publicações.

## 2. Publicações (Post)

A entidade central do sistema é o **Post** — não o Animal. Toda publicação contém foto, legenda, localização, data, autor, espécie, apelido dado pelo autor e status (rua, perdido, encontrado, adoção).

## 3. Animal (opcional)

Um Animal nunca é criado automaticamente. Inicialmente existem apenas Posts independentes. Quando houver evidências suficientes (proximidade geográfica, características semelhantes, reconhecimento por IA, confirmação da comunidade), múltiplas publicações podem ser vinculadas ao mesmo Animal.

## 4. Mapa

O mapa exibe **publicações**, não animais. Um mesmo animal fotografado por três pessoas diferentes gera, inicialmente, três marcadores independentes — um por Post.

---

# Apelidos

O apelido pertence à **publicação**, nunca ao Animal. Pessoas diferentes podem dar apelidos diferentes ao mesmo animal sem que isso gere conflito — todos os apelidos coexistem até que (e mesmo depois que) os Posts sejam vinculados a um Animal consolidado.

---

# Módulos do Produto

## 🏠 Feed

Reúne publicações de quem o usuário segue, além de sugestões por localização, animais próximos, animais perdidos na região e oportunidades de adoção. É a tela inicial e principal do app.

## 📸 Publicações (Post)

Registro colaborativo contendo foto, legenda, localização, data, autor, espécie, apelido e status. Todo Post pertence a um usuário.

## 🐾 Animal (perfil consolidado)

Quando Posts são vinculados, o Animal consolidado passa a ter uma lista de apelidos conhecidos e uma Timeline construída a partir dos Posts e eventos associados.

## ❤️ Adoção

Publicações (Posts) marcadas com status de adoção. Informações extras: castrado, vacinado, vermifugado, idade estimada, porte, responsável, requisitos para adoção.

Fluxo:

```
Post de adoção → Disponível → Interessados → Contato → Adoção → Finalizado
```

## 🔍 Animais Perdidos

Um dos módulos de maior impacto do produto. O usuário cria um Post com status "perdido" contendo: foto, apelido dado por ele, espécie, raça (opcional), cor, porte, idade aproximada, última localização, data do desaparecimento, descrição, telefone/WhatsApp e recompensa (opcional).

Fluxo de status:

```
Perdido → Possível avistamento (novo Post na região) → Encontrado → Caso encerrado
```

### Alerta Comunitário e Encerramento de Caso (ADR-002)

Quando um Post de animal perdido é criado, o sistema gera um alerta geográfico em um raio configurável (ex.: 5 km). No MVP, esse alerta é **derivado localmente em cada dispositivo** (ADR-021): ao abrir o app, o cliente consulta Posts `LOST` recentes na região e exibe o alerta como seção do Feed + notificação local — nunca como documento em `notifications` (não há fan-out sem Cloud Functions, ADR-001; ver também ADR-012 sobre a limitação de push).

O encerramento de um caso **nunca edita o Post original de outra pessoa** — o fluxo oficial é:

```
Victor publica: "Perdi meu cachorro" (Post, status LOST)
        ↓
Maria encontra o animal e publica: "Encontrei um cachorro" (novo Post, status FOUND)
        ↓
O sistema sugere: "Pode ser relacionado ao alerta do Victor"
        ↓
Maria toca em "Relacionar"
        ↓
Victor recebe a notificação e confirma: "Sim, é o meu animal"
        ↓
O sistema vincula os dois Posts ao mesmo Animal — caso encerrado
```

Essa correspondência é sempre uma **sugestão** confirmada pelo dono do caso — nunca um vínculo automático — e passa exclusivamente pelo `AnimalMatchingService` (ver [services.md](services.md) e [architecture-decisions.md](architecture-decisions.md) ADR-002/005).

## 🗺️ Mapa

Visualização geográfica dos Posts, com filtros: Todos, Animais de Rua, Perdidos, Adoção, Encontrados recentemente, ONGs. Cada categoria possui um ícone diferente.

---

# Perfis de Usuário

Além de usuários comuns, o sistema suporta os papéis (`UserRole`) `ONG`, `VET_CLINIC` e `FOSTER` (lar temporário — ver ADR-016 para a distinção entre esse papel e o status `IN_FOSTER` de um Animal).

Cada perfil verificado pode possuir um selo de verificação. A verificação em si é **manual e fora do escopo do MVP** (ADR-017): feita diretamente pela administração do projeto, sem painel administrativo — um painel dedicado é planejado para a Fase 3.

---

# Busca Global

No MVP (ADR-011), a busca é simples: username, espécie e status, via queries diretas do Firestore.

A busca completa por apelido, raça, bairro, cidade e tags — com full-text search de verdade — é uma evolução de Fase 2, quando o produto adota **Typesense** como motor de busca dedicado (ver [tech-stack.md](tech-stack.md)).

---

# Modelo de Dados

O modelo de dados completo (coleções `users`, `posts`, `lostDetails`, `adoptionDetails`, `animals`, `matchSuggestions`, `comments`, `likes`, `follows`, `notifications`, `savedPosts`) está documentado em [data-model.md](data-model.md) — este briefing não duplica a modelagem técnica para evitar divergência entre documentos.

Decisões de produto que resolvem ambiguidades deste briefing (como o fluxo de encerramento de casos de animal perdido, a política de privacidade de localização e o escopo de busca/verificação no MVP) estão registradas em [architecture-decisions.md](architecture-decisions.md).

---

# Navegação

```
🏠 Feed
🗺️ Mapa
➕ Registrar (novo Post)
🔍 Perdidos
❤️ Adoção
👤 Perfil
```

---

# Nota de Versão

Este documento substitui a versão anterior do briefing (que tratava "Sighting"/avistamento como entidade principal e propunha coleções `animals`/`sightings`/`lost_reports`/`adoption_posts` desacopladas de um autor). A partir da v2.0, a entidade central é o **Post**, sempre vinculado a um usuário, e o Animal é uma entidade opcional e derivada — conforme definido em [architecture.md](architecture.md) e [ai-rules.md](ai-rules.md).
