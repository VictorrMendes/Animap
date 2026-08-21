/**
 * FeedService — monta a página do Feed (services.md §2 / ADR-023).
 * MVP: a base lê Posts recentes por `createdAt desc` (um usuário novo não segue ninguém). A
 * composição por chunks de 30 seguidos + merge por cursor + sugestões geográficas intercaladas
 * entra com a feature de follows — a complexidade fica interna ao Service; o Hook recebe página simples.
 */
import {
  collection,
  doc,
  type DocumentData,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  type QueryDocumentSnapshot,
  startAfter,
  where,
} from 'firebase/firestore';

import { auth, db } from '@/shared/services/firebase';
import { PostStatus } from '@/constants/enums';
import type { Post, User } from '@/types';

import type { FeedItem } from '../types';

const DEFAULT_PAGE_SIZE = 10;
const MAX_IN_CHUNK = 30;

export interface FeedCursor {
  authorIds: string[];
  chunkCursors: (QueryDocumentSnapshot<DocumentData> | null)[];
  suggestionCursor: QueryDocumentSnapshot<DocumentData> | null;
}

export interface FeedPage {
  items: FeedItem[];
  nextCursor: FeedCursor | null;
}

async function fetchAuthors(ids: string[]): Promise<Map<string, User>> {
  const unique = [...new Set(ids)];
  const map = new Map<string, User>();
  await Promise.all(
    unique.map(async (id) => {
      const snap = await getDoc(doc(db, 'users', id));
      if (snap.exists()) map.set(id, snap.data() as User);
    }),
  );
  return map;
}

function chunkArray<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

interface FetchedPost {
  doc: QueryDocumentSnapshot<DocumentData>;
  post: Post;
  source: { type: 'chunk'; index: number } | { type: 'suggestion' } | { type: 'global' };
}

export const FeedService = {
  async getPage(
    cursor: FeedCursor | null = null,
    pageSize: number = DEFAULT_PAGE_SIZE,
    geohash?: string
  ): Promise<FeedPage> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Entre para ver o feed.');

    let authorIds: string[] = [];
    let chunkCursors: (QueryDocumentSnapshot<DocumentData> | null)[] = [];
    let suggestionCursor: QueryDocumentSnapshot<DocumentData> | null = null;

    if (!cursor) {
      // Primeira página: busca quem o usuário segue
      const followsCol = collection(db, 'follows');
      const followsSnap = await getDocs(query(followsCol, where('followerId', '==', uid)));
      authorIds = followsSnap.docs.map(d => d.data().followingId as string);
      
      const numChunks = Math.ceil(authorIds.length / MAX_IN_CHUNK);
      chunkCursors = new Array(numChunks).fill(null);
    } else {
      authorIds = cursor.authorIds;
      chunkCursors = cursor.chunkCursors;
      suggestionCursor = cursor.suggestionCursor;
    }

    const chunks = chunkArray(authorIds, MAX_IN_CHUNK);
    const postsCol = collection(db, 'posts');
    const fetchedPosts: FetchedPost[] = [];

    // 1. Buscar dos chunks seguidos
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      if (!chunk || chunk.length === 0) continue;
      
      let q = query(postsCol, where('authorId', 'in', chunk), orderBy('createdAt', 'desc'), limit(pageSize));
      if (chunkCursors[i]) {
        q = query(postsCol, where('authorId', 'in', chunk), orderBy('createdAt', 'desc'), startAfter(chunkCursors[i]), limit(pageSize));
      }
      
      const snap = await getDocs(q);
      snap.docs.forEach(d => {
        fetchedPosts.push({ doc: d, post: d.data() as Post, source: { type: 'chunk', index: i } });
      });
    }

    // 2. Buscar sugestões (se não segue ninguém, cai pro feed global)
    if (authorIds.length === 0) {
      let q = query(postsCol, orderBy('createdAt', 'desc'), limit(pageSize));
      if (suggestionCursor) {
        q = query(postsCol, orderBy('createdAt', 'desc'), startAfter(suggestionCursor), limit(pageSize));
      }
      const snap = await getDocs(q);
      snap.docs.forEach(d => {
        fetchedPosts.push({ doc: d, post: d.data() as Post, source: { type: 'global' } });
      });
    } else if (geohash) {
      // Sugestões geográficas locais de pets PERDIDOS (ADR-021)
      let q = query(postsCol, where('status', '==', PostStatus.LOST), where('geohash', '==', geohash), orderBy('createdAt', 'desc'), limit(pageSize));
      if (suggestionCursor) {
        q = query(postsCol, where('status', '==', PostStatus.LOST), where('geohash', '==', geohash), orderBy('createdAt', 'desc'), startAfter(suggestionCursor), limit(pageSize));
      }
      const snap = await getDocs(q);
      snap.docs.forEach(d => {
        if (!authorIds.includes((d.data() as Post).authorId)) {
          fetchedPosts.push({ doc: d, post: d.data() as Post, source: { type: 'suggestion' } });
        }
      });
    }

    // 3. Merge K-way + Sort
    const uniquePosts = new Map<string, FetchedPost>();
    fetchedPosts.forEach(p => uniquePosts.set(p.post.id, p));
    const sorted = Array.from(uniquePosts.values()).sort((a, b) => {
      return b.post.createdAt.toMillis() - a.post.createdAt.toMillis();
    });

    const pageItems = sorted.slice(0, pageSize);

    // 4. Atualizar os cursores exatos onde cada item parou
    const newChunkCursors = [...chunkCursors];
    let newSuggestionCursor = suggestionCursor;

    pageItems.forEach(item => {
      if (item.source.type === 'chunk') {
        newChunkCursors[item.source.index] = item.doc;
      } else {
        newSuggestionCursor = item.doc;
      }
    });

    const authors = await fetchAuthors(pageItems.map(p => p.post.authorId));

    const items: FeedItem[] = [];
    pageItems.forEach(p => {
      const author = authors.get(p.post.authorId);
      if (author) items.push({ post: p.post, author });
    });

    const nextCursor: FeedCursor | null = pageItems.length > 0 ? {
      authorIds,
      chunkCursors: newChunkCursors,
      suggestionCursor: newSuggestionCursor
    } : null;

    return { items, nextCursor };
  },
};
