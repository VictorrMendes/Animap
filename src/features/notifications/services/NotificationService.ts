/**
 * NotificationService — lista e marca notificações como lidas (services.md §2).
 * As notificações são CRIADAS pelos Services de origem (Like/Comment/Follow) na mesma transação
 * da ação — este Service nunca cria notificação por conta própria.
 */
import {
  collection,
  doc,
  type DocumentData,
  getDocs,
  limit,
  orderBy,
  query,
  type QueryDocumentSnapshot,
  startAfter,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

import { auth, db } from '@/shared/services/firebase';
import type { Notification } from '@/types';

const DEFAULT_PAGE_SIZE = 20;

type Cursor = QueryDocumentSnapshot<DocumentData> | null;

export interface NotificationsPage {
  items: Notification[];
  nextCursor: Cursor;
}

export const NotificationService = {
  async list(cursor: Cursor = null, pageSize: number = DEFAULT_PAGE_SIZE): Promise<NotificationsPage> {
    const uid = auth.currentUser?.uid;
    if (!uid) return { items: [], nextCursor: null };

    const col = collection(db, 'notifications');
    const pageQuery = cursor
      ? query(col, where('recipientId', '==', uid), orderBy('createdAt', 'desc'), startAfter(cursor), limit(pageSize))
      : query(col, where('recipientId', '==', uid), orderBy('createdAt', 'desc'), limit(pageSize));

    const snap = await getDocs(pageQuery);
    const items = snap.docs.map((d) => d.data() as Notification);
    const nextCursor = snap.docs.length === pageSize ? (snap.docs[snap.docs.length - 1] ?? null) : null;
    return { items, nextCursor };
  },

  /** Indicador do sino: há alguma não lida entre as mais recentes? (reusa o índice existente). */
  async hasUnread(): Promise<boolean> {
    const uid = auth.currentUser?.uid;
    if (!uid) return false;
    const snap = await getDocs(
      query(collection(db, 'notifications'), where('recipientId', '==', uid), orderBy('createdAt', 'desc'), limit(15)),
    );
    return snap.docs.some((d) => (d.data() as Notification).read === false);
  },

  async markAsRead(id: string): Promise<void> {
    await updateDoc(doc(db, 'notifications', id), { read: true });
  },

  async markManyAsRead(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const batch = writeBatch(db);
    for (const id of ids) batch.update(doc(db, 'notifications', id), { read: true });
    await batch.commit();
  },

  /**
   * Remove notificações antigas (> 90 dias) e já lidas para economizar espaço.
   * Executado oportunisticamente pelo cliente (LOCAL-35).
   */
  async pruneOld(): Promise<void> {
    const uid = auth.currentUser?.uid;
    if (!uid) return;

    // createdAt é Timestamp no Firestore — comparar com Timestamp, não com número (senão não casa).
    const cutoff = Timestamp.fromMillis(Date.now() - 90 * 24 * 60 * 60 * 1000);
    const q = query(
      collection(db, 'notifications'),
      where('recipientId', '==', uid),
      where('createdAt', '<', cutoff),
      limit(50)
    );

    const snap = await getDocs(q);
    if (snap.empty) return;

    const batch = writeBatch(db);
    let count = 0;
    snap.docs.forEach((d) => {
      if (d.data().read === true) {
        batch.delete(d.ref);
        count++;
      }
    });

    if (count > 0) {
      await batch.commit();
    }
  },
};
