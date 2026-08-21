/**
 * PostService — leitura e criação de Post (services.md §2).
 * getPost: retorna o Post já combinado com lostDetails/adoptionDetails (ADR-003).
 * createPost: sobe as fotos ao Storage e grava o Post + incremento de postsCount + detalhe
 * numa ÚNICA transaction (ADR-001). Ofuscação de localização por status (ADR-009).
 */
import {
  collection,
  doc,
  type DocumentData,
  GeoPoint,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  type QueryDocumentSnapshot,
  runTransaction,
  serverTimestamp,
  startAfter,
  where,
} from 'firebase/firestore';

import { PostStatus, type Species, LocationVisibility } from '@/constants/enums';
import { auth, db } from '@/shared/services/firebase';
import { StorageService } from '@/shared/services/StorageService';
import type { GeoLocation } from '@/shared/utils/geo';
import type { AdoptionDetails, LostDetails, Post, PostWithDetails } from '@/types';

import { RateLimitService } from '@/shared/services/RateLimitService';
import { resolvePostLocation } from '../createPostLogic';

export interface CreatePostInput {
  status: PostStatus;
  species: Species;
  nickname: string;
  caption: string;
  /** URIs locais das fotos (1–5); serão comprimidas e enviadas ao Storage. */
  photoUris: string[];
  location: GeoLocation | null;
  locationVisibility?: LocationVisibility;
  /** Só usado quando status IN (LOST, FOUND). */
  lost?: { contactPhone?: string };
  /** Só usado quando status === ADOPTION. */
  adoption?: { neutered: boolean; vaccinated: boolean; dewormed: boolean };
}

export const PostService = {
  async getPost(id: string): Promise<PostWithDetails | null> {
    const snap = await getDoc(doc(db, 'posts', id));
    if (!snap.exists()) return null;

    const post = snap.data() as Post;
    const result: PostWithDetails = { ...post };

    if (post.status === PostStatus.LOST || post.status === PostStatus.FOUND) {
      const detail = await getDoc(doc(db, 'lostDetails', id));
      if (detail.exists()) result.lostDetails = detail.data() as LostDetails;
    } else if (post.status === PostStatus.ADOPTION) {
      const detail = await getDoc(doc(db, 'adoptionDetails', id));
      if (detail.exists()) result.adoptionDetails = detail.data() as AdoptionDetails;
    }

    return result;
  },

  async getUserPosts(
    userId: string,
    cursor: QueryDocumentSnapshot<DocumentData> | null = null,
    pageSize = 18,
  ): Promise<{ items: Post[]; nextCursor: QueryDocumentSnapshot<DocumentData> | null }> {
    const col = collection(db, 'posts');
    const pageQuery = cursor
      ? query(col, where('authorId', '==', userId), orderBy('createdAt', 'desc'), startAfter(cursor), limit(pageSize))
      : query(col, where('authorId', '==', userId), orderBy('createdAt', 'desc'), limit(pageSize));
    const snap = await getDocs(pageQuery);
    const items = snap.docs.map((d) => d.data() as Post);
    const nextCursor = snap.docs.length === pageSize ? (snap.docs[snap.docs.length - 1] ?? null) : null;
    return { items, nextCursor };
  },

  async createPost(input: CreatePostInput): Promise<string> {
    // Autor SEMPRE derivado da sessão autenticada (fonte da verdade; casa com a Security Rule
    // authorId == request.auth.uid). Nunca confiar num id vindo da UI/store.
    const authorId = auth.currentUser?.uid;
    if (!authorId) throw new Error('Sessão expirada. Entre novamente para publicar.');

    await RateLimitService.checkLimit(authorId, 'posts');

    const postRef = doc(collection(db, 'posts'));
    const postId = postRef.id;
    const isSensitive = input.status === PostStatus.LOST || input.status === PostStatus.FOUND;

    // Upload das fotos fora da transaction (I/O de rede). Órfãos em caso de falha posterior
    // são limpos por rotina futura — trade-off consciente do MVP sem Cloud Functions.
    const photos = await StorageService.uploadPostPhotos(authorId, postId, input.photoUris);

    const resolved = resolvePostLocation(input.status, input.location, input.locationVisibility);

    await runTransaction(db, async (tx) => {
      await RateLimitService.applyLimitTx(tx, authorId, 'posts');

      const data: Record<string, unknown> = {
        id: postId,
        authorId,
        photos,
        caption: input.caption,
        species: input.species,
        nickname: input.nickname,
        status: input.status,
        likesCount: 0,
        commentsCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (resolved) {
        data.location = new GeoPoint(resolved.latitude, resolved.longitude);
        data.geohash = resolved.geohash;
      }
      tx.set(postRef, data);

      // Contador desnormalizado na mesma transaction (ADR-001).
      tx.update(doc(db, 'users', authorId), {
        postsCount: increment(1),
        updatedAt: serverTimestamp(),
      });

      if (isSensitive) {
        const lost: Record<string, unknown> = { postId, lastSeenAt: serverTimestamp() };
        if (input.lost?.contactPhone) lost.contactPhone = input.lost.contactPhone;
        tx.set(doc(db, 'lostDetails', postId), lost);
      } else if (input.status === PostStatus.ADOPTION && input.adoption) {
        tx.set(doc(db, 'adoptionDetails', postId), {
          postId,
          neutered: input.adoption.neutered,
          vaccinated: input.adoption.vaccinated,
          dewormed: input.adoption.dewormed,
          responsibleUserId: authorId,
        });
      }
    });

    return postId;
  },

  async deletePost(postId: string, authorId: string, status: PostStatus): Promise<void> {
    const currentUserId = auth.currentUser?.uid;
    if (!currentUserId || currentUserId !== authorId) {
      throw new Error('Ação não permitida.');
    }

    const postRef = doc(db, 'posts', postId);
    const userRef = doc(db, 'users', authorId);

    await runTransaction(db, async (tx) => {
      tx.delete(postRef);

      if (status === PostStatus.LOST || status === PostStatus.FOUND) {
        tx.delete(doc(db, 'lostDetails', postId));
      } else if (status === PostStatus.ADOPTION) {
        tx.delete(doc(db, 'adoptionDetails', postId));
      }

      tx.update(userRef, {
        postsCount: increment(-1),
      });
    });

    // Em Cloudinary frontend não temos API secret para deleção (apenas upload unsigned).
    // Deleção de imagem orfã será feita em nuvem via webhook/Admin SDK no futuro.
  },
};
