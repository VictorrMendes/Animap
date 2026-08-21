/**
 * AnimalMatchingService — fluxo de sugestão e confirmação de match (ADR-005/010/018/019).
 * Alinhado 1:1 com as Security Rules de `matchSuggestions`/`animals`/`events`:
 * - id determinístico `{postAId}_{postBId}` com postA = Post mais antigo por `createdAt` (ADR-019);
 * - `caseOwnerId` DERIVADO (nunca escolhido pelo cliente): dono do Animal se algum Post já tem
 *   animalId, senão autor do postA;
 * - `animalId` write-once nos Posts; o doc de match só transiciona `status`/`resolvedAt`.
 */
import { collection, doc, runTransaction, serverTimestamp } from 'firebase/firestore';

import { AnimalEventType, AnimalStatus, MatchSuggestionStatus, NotificationType } from '@/constants/enums';
import { auth, db } from '@/shared/services/firebase';
import type { Post } from '@/types';

function buildMatchId(postAId: string, postBId: string): string {
  return `${postAId}_${postBId}`;
}

export const AnimalMatchingService = {
  /**
   * Propõe relacionar dois Posts. Ordena o par por `createdAt` (postA = mais antigo) e deriva
   * o `caseOwnerId` — nunca o aceita como parâmetro (ADR-019). Notifica o dono do caso.
   * Retorna o id da sugestão.
   */
  async proposeMatch(postId1: string, postId2: string): Promise<string> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Entre para sugerir um match.');
    if (postId1 === postId2) throw new Error('Não é possível relacionar um Post com ele mesmo.');

    return runTransaction(db, async (tx) => {
      const snap1 = await tx.get(doc(db, 'posts', postId1));
      const snap2 = await tx.get(doc(db, 'posts', postId2));
      if (!snap1.exists() || !snap2.exists()) throw new Error('Um dos posts não existe.');

      const p1 = snap1.data() as Post;
      const p2 = snap2.data() as Post;
      if (p1.species !== p2.species) throw new Error('Os posts precisam ser da mesma espécie.');

      // ADR-019: postA é o Post mais antigo do par.
      const aIsFirst = p1.createdAt.toMillis() <= p2.createdAt.toMillis();
      const postAId = aIsFirst ? postId1 : postId2;
      const postBId = aIsFirst ? postId2 : postId1;
      const postA = aIsFirst ? p1 : p2;
      const postB = aIsFirst ? p2 : p1;

      if (postA.animalId && postB.animalId && postA.animalId !== postB.animalId) {
        throw new Error('Estes posts já pertencem a animais diferentes.');
      }

      const id = buildMatchId(postAId, postBId);
      const matchRef = doc(db, 'matchSuggestions', id);
      const existing = await tx.get(matchRef);
      if (existing.exists()) throw new Error('Este match já foi sugerido.');

      // caseOwnerId derivado (ADR-019).
      let caseOwnerId: string;
      if (postA.animalId) {
        const a = await tx.get(doc(db, 'animals', postA.animalId));
        caseOwnerId = (a.data() as { caseOwnerId: string }).caseOwnerId;
      } else if (postB.animalId) {
        const a = await tx.get(doc(db, 'animals', postB.animalId));
        caseOwnerId = (a.data() as { caseOwnerId: string }).caseOwnerId;
      } else {
        caseOwnerId = postA.authorId;
      }

      tx.set(matchRef, {
        id,
        postAId,
        postBId,
        proposedBy: uid,
        caseOwnerId,
        status: MatchSuggestionStatus.PENDING,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Notifica o dono do caso (nunca a si mesmo) — mesma transação (ADR-001).
      if (caseOwnerId !== uid) {
        const notifRef = doc(collection(db, 'notifications'));
        tx.set(notifRef, {
          id: notifRef.id,
          recipientId: caseOwnerId,
          type: NotificationType.ANIMAL_MATCH_SUGGESTION,
          actorId: uid,
          postId: postAId,
          matchSuggestionId: id,
          read: false,
          createdAt: serverTimestamp(),
        });
      }

      return id;
    });
  },

  /**
   * O `caseOwnerId` decide: CONFIRMED (cria o Animal e vincula os Posts), REJECTED ou SNOOZED.
   * Só a confirmação cria `animals/{id}` + eventos POST na Timeline (ADR-004/018).
   */
  async resolveMatch(matchId: string, decision: MatchSuggestionStatus): Promise<void> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Não autenticado.');
    if (decision === MatchSuggestionStatus.PENDING) throw new Error('Decisão inválida.');

    await runTransaction(db, async (tx) => {
      const matchRef = doc(db, 'matchSuggestions', matchId);
      const matchSnap = await tx.get(matchRef);
      if (!matchSnap.exists()) throw new Error('Match não encontrado.');

      const match = matchSnap.data() as {
        postAId: string;
        postBId: string;
        caseOwnerId: string;
        status: MatchSuggestionStatus;
      };
      if (match.caseOwnerId !== uid) throw new Error('Apenas o dono do caso pode resolver esta sugestão.');
      if (match.status !== MatchSuggestionStatus.PENDING) throw new Error('Este match já foi resolvido.');

      if (decision !== MatchSuggestionStatus.CONFIRMED) {
        tx.update(matchRef, { status: decision, resolvedAt: serverTimestamp() });
        return;
      }

      // CONFIRMED — precisa dos dados dos Posts (leitura antes de qualquer escrita).
      const aSnap = await tx.get(doc(db, 'posts', match.postAId));
      const bSnap = await tx.get(doc(db, 'posts', match.postBId));
      if (!aSnap.exists() || !bSnap.exists()) throw new Error('Um dos posts não existe mais.');
      const postA = aSnap.data() as Post;
      const postB = bSnap.data() as Post;

      const animalRef = doc(collection(db, 'animals'));
      const animalId = animalRef.id;
      const knownNicknames = [...new Set([postA.nickname, postB.nickname].filter(Boolean))];

      tx.set(animalRef, {
        id: animalId,
        species: postA.species,
        knownNicknames,
        linkedPosts: [match.postAId, match.postBId],
        // Estado consolidado inicial; independente do Post e ajustado pelo caseOwner depois (ADR-008).
        status: AnimalStatus.STREET,
        caseOwnerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // animalId write-once nos Posts (ADR-019) — só vincula quem ainda não tem.
      if (!postA.animalId) tx.update(doc(db, 'posts', match.postAId), { animalId });
      if (!postB.animalId) tx.update(doc(db, 'posts', match.postBId), { animalId });

      // Eventos POST na Timeline (ADR-004) — gerados pela transação de confirmação.
      for (const postId of [match.postAId, match.postBId]) {
        const evRef = doc(collection(db, 'animals', animalId, 'events'));
        tx.set(evRef, {
          id: evRef.id,
          animalId,
          type: AnimalEventType.POST,
          postId,
          description: 'Post vinculado ao animal.',
          occurredAt: serverTimestamp(),
        });
      }

      // Doc de match: as rules só permitem alterar status/resolvedAt (nunca animalId aqui).
      tx.update(matchRef, { status: MatchSuggestionStatus.CONFIRMED, resolvedAt: serverTimestamp() });
    });
  },
};
