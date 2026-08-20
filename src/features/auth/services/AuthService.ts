/**
 * AuthService — Login, cadastro, sessão e logout (services.md §5).
 * No cadastro, reserva o `username` via transaction na coleção `usernames` (ADR-022).
 * Única porta de acesso ao Firebase Auth/Firestore para autenticação — nunca na UI.
 */
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, runTransaction, serverTimestamp } from 'firebase/firestore';

import { UserRole } from '@/constants/enums';
import { auth, db } from '@/shared/services/firebase';
import type { User } from '@/types';

import type { LoginInput, SignUpInput } from '../schemas';

const USERNAME_TAKEN = 'USERNAME_TAKEN';

function mapAuthError(error: unknown): Error {
  if (error instanceof Error && 'code' in error) {
    const code = (error as { code: string }).code;
    switch (code) {
      case 'auth/email-already-in-use':
        return new Error('Este e-mail já está em uso.');
      case 'auth/invalid-email':
        return new Error('E-mail inválido.');
      case 'auth/weak-password':
        return new Error('Senha muito fraca (mínimo 6 caracteres).');
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return new Error('E-mail ou senha incorretos.');
      case 'auth/too-many-requests':
        return new Error('Muitas tentativas. Tente novamente mais tarde.');
      case 'auth/network-request-failed':
        return new Error('Sem conexão. Verifique sua internet.');
    }
  }
  if (error instanceof Error && error.message === USERNAME_TAKEN) {
    return new Error('Este nome de usuário já está em uso.');
  }
  return new Error('Não foi possível concluir. Tente novamente.');
}

async function fetchUser(uid: string): Promise<User | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? (snap.data() as User) : null;
}

export const AuthService = {
  async signIn({ email, password }: LoginInput): Promise<User> {
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const user = await fetchUser(cred.user.uid);
      if (!user) throw new Error('Perfil não encontrado.');
      return user;
    } catch (error) {
      throw mapAuthError(error);
    }
  },

  async signUp({ displayName, username, email, password }: SignUpInput): Promise<User> {
    // Pré-checagem de disponibilidade (feedback antes de criar a conta de auth).
    const usernameRef = doc(db, 'usernames', username);
    const existing = await getDoc(usernameRef).catch(() => null);
    if (existing?.exists()) throw mapAuthError(new Error(USERNAME_TAKEN));

    let created: FirebaseUser | null = null;
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      created = cred.user;
      const uid = cred.user.uid;

      // Reserva do username + criação do perfil na MESMA transaction (ADR-022).
      await runTransaction(db, async (tx) => {
        const reservation = await tx.get(usernameRef);
        if (reservation.exists()) throw new Error(USERNAME_TAKEN);

        tx.set(usernameRef, { userId: uid });
        tx.set(doc(db, 'users', uid), {
          id: uid,
          displayName,
          username,
          role: UserRole.USER,
          isVerified: false,
          followersCount: 0,
          followingCount: 0,
          postsCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      await updateProfile(cred.user, { displayName }).catch(() => undefined);

      const user = await fetchUser(uid);
      if (!user) throw new Error('Falha ao criar o perfil.');
      return user;
    } catch (error) {
      // Evita conta de auth órfã caso a reserva/perfil falhe (ex.: corrida de username).
      if (created) await created.delete().catch(() => undefined);
      throw mapAuthError(error);
    }
  },

  async signOut(): Promise<void> {
    await firebaseSignOut(auth);
  },

  /** Observa a sessão persistida; chama cb com o User (ou null). Retorna unsubscribe. */
  subscribeToSession(cb: (user: User | null) => void): () => void {
    return onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        cb(null);
        return;
      }
      const user = await fetchUser(fbUser.uid).catch(() => null);
      cb(user);
    });
  },
};
