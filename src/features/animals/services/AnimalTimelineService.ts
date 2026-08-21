/**
 * AnimalTimelineService — Timeline do Animal como subcoleção `events` (ADR-004).
 * `POST` e `STATUS_CHANGE` são gerados pelo sistema (transação de origem, ex.: confirmação de
 * match) — nunca por aqui. `addEvent` cobre apenas eventos manuais de usuário
 * verificado/dono do caso (ONG_UPDATE/VACCINATION/ADOPTION/FOSTER).
 */
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  type DocumentData,
  type QueryDocumentSnapshot,
  type Timestamp,
} from 'firebase/firestore';

import { AnimalEventType } from '@/constants/enums';
import { auth, db } from '@/shared/services/firebase';

export interface AnimalEvent {
  id: string;
  animalId: string;
  type: AnimalEventType;
  postId?: string;
  actorId?: string;
  description: string;
  occurredAt: Timestamp;
}

const MANUAL_EVENT_TYPES: readonly AnimalEventType[] = [
  AnimalEventType.ONG_UPDATE,
  AnimalEventType.VACCINATION,
  AnimalEventType.ADOPTION,
  AnimalEventType.FOSTER,
];

export const AnimalTimelineService = {
  /**
   * Registra um evento manual na Timeline. `POST`/`STATUS_CHANGE` são automáticos e recusados aqui.
   * A autorização real (caseOwner ou role verificado) é reforçada pelas Security Rules.
   */
  async addEvent(animalId: string, type: AnimalEventType, description: string): Promise<string> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Não autenticado.');
    if (!MANUAL_EVENT_TYPES.includes(type)) {
      throw new Error('Este tipo de evento é gerado automaticamente pelo sistema.');
    }

    const eventRef = doc(collection(db, 'animals', animalId, 'events'));
    await setDoc(eventRef, {
      id: eventRef.id,
      animalId,
      type,
      actorId: uid,
      description,
      occurredAt: serverTimestamp(),
    });

    return eventRef.id;
  },

  /**
   * Lista eventos cronologicamente (mais recente primeiro), paginado por cursor (performance.md).
   */
  async listEvents(
    animalId: string,
    pageSize = 20,
    cursor: QueryDocumentSnapshot<DocumentData> | null = null,
  ): Promise<{ events: AnimalEvent[]; nextCursor: QueryDocumentSnapshot<DocumentData> | null }> {
    const eventsCol = collection(db, 'animals', animalId, 'events');
    const q = cursor
      ? query(eventsCol, orderBy('occurredAt', 'desc'), startAfter(cursor), limit(pageSize))
      : query(eventsCol, orderBy('occurredAt', 'desc'), limit(pageSize));

    const snap = await getDocs(q);
    const events = snap.docs.map((d) => d.data() as AnimalEvent);
    const nextCursor = snap.docs.length === pageSize ? snap.docs[snap.docs.length - 1]! : null;
    return { events, nextCursor };
  },
};
