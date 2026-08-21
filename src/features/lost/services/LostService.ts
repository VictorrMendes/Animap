import { collection, getDocs, limit, orderBy, query, startAfter, where, type QueryDocumentSnapshot, type DocumentData, doc, getDoc, type QueryConstraint } from 'firebase/firestore';
import { db } from '@/shared/services/firebase';
import { PostStatus } from '@/constants/enums';
import type { Post, LostDetails, PostWithDetails, User } from '@/types';

type Cursor = QueryDocumentSnapshot<DocumentData> | null;

export const LostService = {
  async listLost(
    geohashPrefix?: string,
    cursor: Cursor = null,
    pageSize = 20,
  ): Promise<{ items: { post: PostWithDetails; author: User }[]; nextCursor: Cursor }> {
    const col = collection(db, 'posts');
    
    let baseQueries: QueryConstraint[] = [
      where('status', 'in', [PostStatus.LOST, PostStatus.FOUND]),
    ];
    
    // Se passar geohash, filtra os perdidos próximos (ex: alertas comunitários ADR-021)
    if (geohashPrefix) {
      baseQueries.push(
        where('geohash', '>=', geohashPrefix),
        where('geohash', '<', geohashPrefix + '\uf8ff')
      );
      // Quando tem filtro de range, o orderBy tem que bater com o range primeiro.
      // Assumindo que temos o índice (status, geohash) conforme documentado.
    } else {
      baseQueries.push(orderBy('createdAt', 'desc'));
    }

    let q = query(col, ...baseQueries, limit(pageSize));
    if (cursor) {
      q = query(col, ...baseQueries, startAfter(cursor), limit(pageSize));
    }

    const snap = await getDocs(q);
    const posts = snap.docs.map(d => d.data() as Post);
    
    // Buscar detalhes e autores otimizados (evitando N+1 para usuários repetidos)
    const detailSnaps = await Promise.all(posts.map(p => getDoc(doc(db, 'lostDetails', p.id))));
    const detailsMap = new Map(detailSnaps.map((snap, i) => [posts[i]!.id, snap.exists() ? snap.data() as LostDetails : undefined]));

    const uniqueAuthorIds = [...new Set(posts.map(p => p.authorId))];
    const authorSnaps = await Promise.all(uniqueAuthorIds.map(id => getDoc(doc(db, 'users', id))));
    const authorsMap = new Map(authorSnaps.map(snap => [
      snap.id, 
      snap.exists() ? snap.data() as User : { id: snap.id, username: 'Desconhecido' } as User
    ]));

    const items = posts.map(p => ({
      post: { ...p, lostDetails: detailsMap.get(p.id) } as PostWithDetails,
      author: authorsMap.get(p.authorId)!
    }));

    const nextCursor = snap.docs.length === pageSize ? (snap.docs[snap.docs.length - 1] as QueryDocumentSnapshot<DocumentData> | undefined) || null : null;
    return { items, nextCursor };
  }
};
