/**
 * CommentService — comentários de um Post (services.md §2). Criação em transaction única
 * (ADR-001): grava o comentário e incrementa posts.commentsCount. Listagem paginada por cursor.
 */
import {
  collection,
  doc,
  type DocumentData,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  type QueryDocumentSnapshot,
  runTransaction,
  serverTimestamp,
  startAfter,
  where,
} from 'firebase/firestore';

import { NotificationType } from '@/constants/enums';
import { auth, db } from '@/shared/services/firebase';
import type { Comment } from '@/types';

const DEFAULT_PAGE_SIZE = 15;

type Cursor = QueryDocumentSnapshot<DocumentData> | null;

export interface CommentsPage {
  items: Comment[];
  nextCursor: Cursor;
}

export const CommentService = {
  async addComment(postId: string, text: string): Promise<void> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Entre para comentar.');

    const commentRef = doc(collection(db, 'comments'));
    const postRef = doc(db, 'posts', postId);

    await runTransaction(db, async (tx) => {
      const postSnap = await tx.get(postRef);

      tx.set(commentRef, {
        id: commentRef.id,
        postId,
        authorId: uid,
        text,
        likesCount: 0,
        createdAt: serverTimestamp(),
      });
      tx.update(postRef, { commentsCount: increment(1) });

      const authorId = postSnap.exists() ? (postSnap.data().authorId as string) : null;
      if (authorId && authorId !== uid) {
        const notifRef = doc(collection(db, 'notifications'));
        tx.set(notifRef, {
          id: notifRef.id,
          recipientId: authorId,
          type: NotificationType.COMMENT,
          actorId: uid,
          postId,
          commentId: commentRef.id,
          read: false,
          createdAt: serverTimestamp(),
        });
      }
    });
  },

  async listComments(
    postId: string,
    cursor: Cursor = null,
    pageSize: number = DEFAULT_PAGE_SIZE,
  ): Promise<CommentsPage> {
    const col = collection(db, 'comments');
    const pageQuery = cursor
      ? query(col, where('postId', '==', postId), orderBy('createdAt', 'desc'), startAfter(cursor), limit(pageSize))
      : query(col, where('postId', '==', postId), orderBy('createdAt', 'desc'), limit(pageSize));

    const snap = await getDocs(pageQuery);
    const items = snap.docs.map((d) => d.data() as Comment);
    const nextCursor = snap.docs.length === pageSize ? (snap.docs[snap.docs.length - 1] ?? null) : null;
    return { items, nextCursor };
  },
};
