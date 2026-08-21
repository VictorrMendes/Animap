/**
 * LikeService — curtir/descurtir Post (services.md §2). Transaction única (ADR-001):
 * grava/remove likes/{userId}_POST_{postId} e ajusta posts.likesCount em ±1.
 * (Notificação de LIKE será criada na mesma transação quando o ciclo de notificações chegar.)
 */
import { collection, doc, getDoc, increment, runTransaction, serverTimestamp } from 'firebase/firestore';

import { LikeTargetType, NotificationType } from '@/constants/enums';
import { auth, db } from '@/shared/services/firebase';
import { RateLimitService } from '@/shared/services/RateLimitService';

import { likeId } from '../likeId';

export const LikeService = {
  async togglePostLike(postId: string): Promise<boolean> {
    try {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error('Entre para curtir.');

      await RateLimitService.checkLimit(uid, 'likes');

      const likeRef = doc(db, 'likes', likeId(uid, LikeTargetType.POST, postId));
      const postRef = doc(db, 'posts', postId);

      return await runTransaction(db, async (tx) => {
        const likeSnap = await tx.get(likeRef);
        const postSnap = await tx.get(postRef);
        await RateLimitService.applyLimitTx(tx, uid, 'likes');

        if (likeSnap.exists()) {
          tx.delete(likeRef);
          tx.update(postRef, { likesCount: increment(-1) });
          return false;
        }

        tx.set(likeRef, {
          id: likeRef.id,
          userId: uid,
          targetType: LikeTargetType.POST,
          targetId: postId,
          createdAt: serverTimestamp(),
        });
        tx.update(postRef, { likesCount: increment(1) });

        const authorId = postSnap.exists() ? (postSnap.data().authorId as string) : null;
        if (authorId && authorId !== uid) {
          const notifRef = doc(collection(db, 'notifications'));
          tx.set(notifRef, {
            id: notifRef.id,
            recipientId: authorId,
            type: NotificationType.LIKE,
            actorId: uid,
            postId,
            read: false,
            createdAt: serverTimestamp(),
          });
        }
        return true;
      });
    } catch (e: any) {
      console.error('LikeService.togglePostLike ERROR:', e.message, e.code, e);
      throw e;
    }
  },

  /** Alterna a curtida do Comentário. Retorna o novo estado (true = curtido). */
  async toggleCommentLike(commentId: string): Promise<boolean> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Entre para curtir.');

    await RateLimitService.checkLimit(uid, 'likes');

    const likeRef = doc(db, 'likes', likeId(uid, LikeTargetType.COMMENT, commentId));
    const commentRef = doc(db, 'comments', commentId);

    return runTransaction(db, async (tx) => {
      const likeSnap = await tx.get(likeRef);
      const commentSnap = await tx.get(commentRef);
      await RateLimitService.applyLimitTx(tx, uid, 'likes');

      if (likeSnap.exists()) {
        tx.delete(likeRef);
        tx.update(commentRef, { likesCount: increment(-1) });
        return false;
      }

      tx.set(likeRef, {
        id: likeRef.id,
        userId: uid,
        targetType: LikeTargetType.COMMENT,
        targetId: commentId,
        createdAt: serverTimestamp(),
      });
      tx.update(commentRef, { likesCount: increment(1) });

      const authorId = commentSnap.exists() ? (commentSnap.data().authorId as string) : null;
      const postId = commentSnap.exists() ? (commentSnap.data().postId as string) : null;
      if (authorId && postId && authorId !== uid) {
        const notifRef = doc(collection(db, 'notifications'));
        tx.set(notifRef, {
          id: notifRef.id,
          recipientId: authorId,
          type: NotificationType.LIKE,
          actorId: uid,
          postId,
          commentId,
          read: false,
          createdAt: serverTimestamp(),
        });
      }
      return true;
    });
  },

  /** Se o usuário atual já curtiu o Post. */
  async isPostLiked(postId: string): Promise<boolean> {
    const uid = auth.currentUser?.uid;
    if (!uid) return false;
    const snap = await getDoc(doc(db, 'likes', likeId(uid, LikeTargetType.POST, postId)));
    return snap.exists();
  },

  /** Se o usuário atual já curtiu o Comentário. */
  async isCommentLiked(commentId: string): Promise<boolean> {
    const uid = auth.currentUser?.uid;
    if (!uid) return false;
    const snap = await getDoc(doc(db, 'likes', likeId(uid, LikeTargetType.COMMENT, commentId)));
    return snap.exists();
  },
};
