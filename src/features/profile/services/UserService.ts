/**
 * UserService — leitura/edição de perfil de usuário (services.md §5).
 * Neste ciclo, apenas leitura (getUser) — usado na tela de detalhe do Post e no Perfil.
 */
import { doc, getDoc } from 'firebase/firestore';

import { db } from '@/shared/services/firebase';
import type { User } from '@/types';

export const UserService = {
  async getUser(id: string): Promise<User | null> {
    const snap = await getDoc(doc(db, 'users', id));
    return snap.exists() ? (snap.data() as User) : null;
  },
};
