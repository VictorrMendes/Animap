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
import { RateLimitService } from '@/shared/services/RateLimitService';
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

    await RateLimitService.checkLimit(uid, 'comments');

    const commentRef = doc(collection(db, 'comments'));
    const postRef = doc(db, 'posts', postId);

    await runTransaction(db, async (tx) => {
      // Leitura antes da escrita: applyLimitTx (get+set de rateLimits) vem depois do get do post.
      const postSnap = await tx.get(postRef);
      await RateLimitService.applyLimitTx(tx, uid, 'comments');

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

  async deleteComment(postId: string, commentId: string): Promise<void> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Entre para excluir o comentário.');

    const commentRef = doc(db, 'comments', commentId);
    const postRef = doc(db, 'posts', postId);

    await runTransaction(db, async (tx) => {
      const commentSnap = await tx.get(commentRef);
      if (!commentSnap.exists()) return;
      
      const commentData = commentSnap.data() as Comment;
      if (commentData.authorId !== uid) throw new Error('Você só pode excluir seus próprios comentários.');

      tx.delete(commentRef);
      tx.update(postRef, { commentsCount: increment(-1) });
    });
  },

  async editComment(commentId: string, newText: string): Promise<void> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Entre para editar o comentário.');

    const commentRef = doc(db, 'comments', commentId);

    await runTransaction(db, async (tx) => {
      const commentSnap = await tx.get(commentRef);
      if (!commentSnap.exists()) throw new Error('Comentário não encontrado.');
      
      const commentData = commentSnap.data() as Comment;
      if (commentData.authorId !== uid) throw new Error('Você só pode editar seus próprios comentários.');

      tx.update(commentRef, { text: newText });
    });
  },
};
