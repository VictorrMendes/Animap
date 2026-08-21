/**
 * FollowService — seguir/deixar de seguir (services.md §2). Transaction única (ADR-001):
 * grava/remove follows/{followerId}_{followingId} e ajusta followersCount(alvo)/followingCount(eu).
 */
import { collection, doc, getDoc, increment, runTransaction, serverTimestamp } from 'firebase/firestore';

import { NotificationType } from '@/constants/enums';
import { auth, db } from '@/shared/services/firebase';
import { RateLimitService } from '@/shared/services/RateLimitService';

import { followId } from '../followId';

export const FollowService = {
  /** Alterna o follow do usuário alvo. Retorna o novo estado (true = seguindo). */
  async toggleFollow(targetUserId: string): Promise<boolean> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Entre para seguir.');
    if (uid === targetUserId) throw new Error('Você não pode seguir a si mesmo.');

    await RateLimitService.checkLimit(uid, 'follows');

    const followRef = doc(db, 'follows', followId(uid, targetUserId));
    const meRef = doc(db, 'users', uid);
    const targetRef = doc(db, 'users', targetUserId);

    return runTransaction(db, async (tx) => {
      // Leitura antes da escrita: applyLimitTx (get+set de rateLimits) vem depois do get do follow.
      const followSnap = await tx.get(followRef);
      await RateLimitService.applyLimitTx(tx, uid, 'follows');
      if (followSnap.exists()) {
        tx.delete(followRef);
        tx.update(targetRef, { followersCount: increment(-1) });
        tx.update(meRef, { followingCount: increment(-1) });
        return false;
      }
      tx.set(followRef, {
        id: followRef.id,
        followerId: uid,
        followingId: targetUserId,
        createdAt: serverTimestamp(),
      });
      tx.update(targetRef, { followersCount: increment(1) });
      tx.update(meRef, { followingCount: increment(1) });

      // Notifica quem foi seguido (nunca a si mesmo — já garantido acima).
      const notifRef = doc(collection(db, 'notifications'));
      tx.set(notifRef, {
        id: notifRef.id,
        recipientId: targetUserId,
        type: NotificationType.FOLLOW,
        actorId: uid,
        read: false,
        createdAt: serverTimestamp(),
      });
      return true;
    });
  },

  async isFollowing(targetUserId: string): Promise<boolean> {
    const uid = auth.currentUser?.uid;
    if (!uid) return false;
    const snap = await getDoc(doc(db, 'follows', followId(uid, targetUserId)));
    return snap.exists();
  },
};
