/**
 * LikeService — curtir/descurtir Post (services.md §2). Transaction única (ADR-001):
 * grava/remove likes/{userId}_POST_{postId} e ajusta posts.likesCount em ±1.
 * (Notificação de LIKE será criada na mesma transação quando o ciclo de notificações chegar.)
 */
import { collection, doc, getDoc, increment, runTransaction, serverTimestamp } from 'firebase/firestore';

import { LikeTargetType, NotificationType } from '@/constants/enums';
import { auth, db } from '@/shared/services/firebase';

import { likeId } from '../likeId';

export const LikeService = {
  /** Alterna a curtida do Post. Retorna o novo estado (true = curtido). */
  async togglePostLike(postId: string): Promise<boolean> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Entre para curtir.');

    const likeRef = doc(db, 'likes', likeId(uid, LikeTargetType.POST, postId));
    const postRef = doc(db, 'posts', postId);

    return runTransaction(db, async (tx) => {
      // Leituras antes das escritas (regra das transactions).
      const likeSnap = await tx.get(likeRef);
      const postSnap = await tx.get(postRef);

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

      // Notifica o autor do Post (nunca a si mesmo) na mesma transação.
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
  },

  /** Se o usuário atual já curtiu o Post. */
  async isPostLiked(postId: string): Promise<boolean> {
    const uid = auth.currentUser?.uid;
    if (!uid) return false;
    const snap = await getDoc(doc(db, 'likes', likeId(uid, LikeTargetType.POST, postId)));
    return snap.exists();
  },
};
