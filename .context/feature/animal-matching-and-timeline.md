---
id: animal-matching-and-timeline
status: active
title: Lógica de Resolução e Ciclo de Vida de Animais (Matching e Timeline)
type: feature
updated: 2026-08-20
---
Implementação das lógicas fundamentais em torno do ciclo de vida de um `Animal` (ADR-004, ADR-005, ADR-018 e ADR-019).
- **AnimalMatchingService**: Suporta a criação idempotente de sugestões de pareamento (`proposeMatch`) usando chaves determinísticas formadas pelas IDs ordenadas dos posts Perdido/Encontrado. Resolve a sugestão (`resolveMatch`) que, se aceita, instiga a gravação *write-once* de um novo animal e atrela a referência `animalId` nos dois posts mutuamente vinculados.
- **AnimalTimelineService**: Gerencia a subcoleção isolada `events` na entidade `Animal` para log de vacinas, adoções ou registros de desaparecimentos passados, visando escalabilidade estrutural.