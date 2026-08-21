import { collection, getDocs, limit, query, type QueryConstraint, where } from 'firebase/firestore';
import { db } from '@/shared/services/firebase';
import type { Post, User } from '@/types';
import type { PostStatus, Species } from '@/constants/enums';

export const SearchService = {
  /**
   * Busca usuários por prefixo de username.
   */
  async searchUsersByUsername(prefix: string, maxResults = 10): Promise<User[]> {
    if (!prefix || prefix.length < 2) return [];
    
    const searchPrefix = prefix.toLowerCase();
    const col = collection(db, 'users');
    // Para prefix search no Firestore, usamos >= prefix e <= prefix + \uf8ff
    const q = query(
      col,
      where('username', '>=', searchPrefix),
      where('username', '<', searchPrefix + '\uf8ff'),
      limit(maxResults)
    );
    
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data() as User);
  },

  /**
   * Busca posts por espécie e opcionalmente por status.
   */
  async searchPosts(species: Species, status?: PostStatus, maxResults = 20): Promise<Post[]> {
    const col = collection(db, 'posts');
    
    const constraints: QueryConstraint[] = [
      where('species', '==', species)
    ];
    
    if (status) {
      constraints.push(where('status', '==', status));
    }
    
    constraints.push(limit(maxResults));
    
    const q = query(col, ...constraints);
    const snap = await getDocs(q);
    
    return snap.docs.map(d => d.data() as Post);
  }
};
