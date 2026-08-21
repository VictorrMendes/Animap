/**
 * UserService — leitura/edição de perfil de usuário (services.md §5).
 */
import { deleteUser, signOut } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  where,
  writeBatch,
} from 'firebase/firestore';

import { PostStatus } from '@/constants/enums';
import { auth, db } from '@/shared/services/firebase';
import type { Post, User } from '@/types';

export const UserService = {
  async getUser(id: string): Promise<User | null> {
    const snap = await getDoc(doc(db, 'users', id));
    return snap.exists() ? (snap.data() as User) : null;
  },

  async updateProfile(data: Partial<Pick<User, 'displayName' | 'bio' | 'avatarUrl'>>): Promise<void> {
    const userId = auth.currentUser?.uid;
    if (!userId) throw new Error('Sessão expirada. Entre novamente.');
    
    await runTransaction(db, async (tx) => {
      const userRef = doc(db, 'users', userId);
      tx.update(userRef, data);
    });
  },

  async changeUsername(currentUsername: string | null, newUsername: string): Promise<void> {
    const userId = auth.currentUser?.uid;
    if (!userId) throw new Error('Sessão expirada. Entre novamente.');

    const lowerNew = newUsername.toLowerCase();
    const newUsernameRef = doc(db, 'usernames', lowerNew);
    const userRef = doc(db, 'users', userId);

    let oldUsernameRef = null;
    if (currentUsername) {
      oldUsernameRef = doc(db, 'usernames', currentUsername.toLowerCase());
    }

    await runTransaction(db, async (tx) => {
      const newSnap = await tx.get(newUsernameRef);
      if (newSnap.exists() && newSnap.data()?.userId !== userId) {
        throw new Error('Username já está em uso.');
      }

      if (oldUsernameRef && currentUsername?.toLowerCase() !== lowerNew) {
        tx.delete(oldUsernameRef);
      }

      tx.set(newUsernameRef, { userId });
      tx.update(userRef, { username: newUsername });
    });
  },

  async deleteAccount(): Promise<void> {
    const userId = auth.currentUser?.uid;
    if (!userId) throw new Error('Sessão expirada. Entre novamente.');

    const userDoc = await getDoc(doc(db, 'users', userId));
    if (!userDoc.exists()) return;
    const user = userDoc.data() as User;

    // Delete posts in batches of 50
    let hasMore = true;
    while (hasMore) {
      const postsQuery = query(
        collection(db, 'posts'),
        where('authorId', '==', userId),
        limit(50)
      );
      const postsSnap = await getDocs(postsQuery);
      if (postsSnap.empty) {
        hasMore = false;
        break;
      }
      
      const batch = writeBatch(db);
      for (const d of postsSnap.docs) {
        const post = d.data() as Post;
        batch.delete(d.ref);
        
        if (post.status === PostStatus.LOST || post.status === PostStatus.FOUND) {
          batch.delete(doc(db, 'lostDetails', post.id));
        } else if (post.status === PostStatus.ADOPTION) {
          batch.delete(doc(db, 'adoptionDetails', post.id));
        }
      }
      await batch.commit();
    }

    // Delete user profile and username reservation
    const finalBatch = writeBatch(db);
    finalBatch.delete(doc(db, 'users', userId));
    
    if (user.username) {
      finalBatch.delete(doc(db, 'usernames', user.username.toLowerCase()));
    }

    await finalBatch.commit();

    // Encerra a sessão de fato: apagar só os docs do Firestore NÃO dispara onAuthStateChanged,
    // então sem isto o usuário ficaria "meio-logado". Apaga a conta de Auth (completa a LGPD —
    // remove o e-mail); se exigir re-login recente, cai para signOut. Ambos disparam o listener
    // e levam o app de volta ao login.
    const current = auth.currentUser;
    if (current) {
      try {
        await deleteUser(current);
      } catch {
        await signOut(auth);
      }
    }
  },
};
