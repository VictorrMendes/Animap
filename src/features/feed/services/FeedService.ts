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
} from 'firebase/firestore';

import { db } from '@/shared/services/firebase';
import type { Post, User } from '@/types';

import type { FeedItem } from '../types';

const DEFAULT_PAGE_SIZE = 10;

type Cursor = QueryDocumentSnapshot<DocumentData> | null;

export interface FeedPage {
  items: FeedItem[];
  nextCursor: Cursor;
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

export const FeedService = {
  async getPage(cursor: Cursor = null, pageSize: number = DEFAULT_PAGE_SIZE): Promise<FeedPage> {
    const posts = collection(db, 'posts');
    const pageQuery = cursor
      ? query(posts, orderBy('createdAt', 'desc'), startAfter(cursor), limit(pageSize))
      : query(posts, orderBy('createdAt', 'desc'), limit(pageSize));

    const snap = await getDocs(pageQuery);
    const docs = snap.docs;

    const authors = await fetchAuthors(docs.map((d) => (d.data() as Post).authorId));

    const items: FeedItem[] = [];
    for (const d of docs) {
      const post = d.data() as Post;
      const author = authors.get(post.authorId);
      if (author) items.push({ post, author });
    }

    const nextCursor = docs.length === pageSize ? (docs[docs.length - 1] ?? null) : null;
    return { items, nextCursor };
  },
};
