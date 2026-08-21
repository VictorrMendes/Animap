---
id: feed-composition
status: active
title: "Composição do Feed: K-Way Merge, Chunks e Sugestões Geográficas"
type: feature
updated: 2026-08-20
---
O `FeedService.getPage` compõe as publicações no cliente usando técnica de K-Way Merge e cursores isolados, superando o limite de cláusula 'in' no Firestore (ADR-023). 
1. Lê todos os `followingId` que o usuário logado segue.
2. Divide em blocos (chunks) de até 30 IDs. 
3. Executa a query limit+orderBy `createdAt` para cada bloco em paralelo usando um array de estado interno de paginação (um cursor por chunk).
4. Caso tenha fornecido o `geohash`, intercala localmente consultas geográficas de posts de Adoção (`status === ADOPTION`).
5. Ordena todos os resultados em memória, descarta excedentes, avança os cursores exatos e retorna para o `useInfiniteQuery`.