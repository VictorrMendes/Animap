/**
 * Tipos de domínio globais — fonte da verdade: docs/data-model.md.
 * A entidade central é o Post; Animal é derivado (não modelado neste ciclo).
 */
import type { GeoPoint, Timestamp } from 'firebase/firestore';

import type {
  LocationVisibility,
  NotificationType,
  PostStatus,
  Size,
  Species,
  UserRole,
} from '@/constants/enums';

export interface User {
  id: string;
  displayName: string;
  username: string;
  bio?: string;
  avatarUrl?: string;
  role: UserRole;
  isVerified: boolean;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Post {
  id: string;
  authorId: string;

  photos: string[];
  caption: string;

  species: Species;
  /** Pertence sempre ao Post — nunca "nome oficial" de um Animal (ai-rules §2). */
  nickname: string;

  status: PostStatus;

  /** Já ofuscada quando status é LOST/FOUND (ADR-009). Ausente quando ADOPTION+HIDDEN. */
  location?: GeoPoint;
  geohash?: string;
  /** Só relevante quando status === ADOPTION; default APPROXIMATE. */
  locationVisibility?: LocationVisibility;

  /** Só existe após confirmação de match (ADR-005/018/019) — nunca escrito na criação. */
  animalId?: string;

  likesCount: number;
  commentsCount: number;

  createdAt: Timestamp;
  updatedAt: Timestamp;
}

/** 1:1 com Post, apenas quando status IN (LOST, FOUND) — ADR-003. Mesmo id do Post. */
export interface LostDetails {
  postId: string;
  breed?: string;
  color?: string;
  size?: Size;
  contactPhone?: string;
  contactWhatsapp?: string;
  reward?: string;
  lastSeenAt: Timestamp;
}

/** 1:1 com Post, apenas quando status === ADOPTION — ADR-003. Mesmo id do Post. */
export interface AdoptionDetails {
  postId: string;
  neutered: boolean;
  vaccinated: boolean;
  dewormed: boolean;
  estimatedAge?: string;
  size?: Size;
  responsibleUserId: string;
  requirements?: string[];
}

/** Post já combinado com seu detalhe (ADR-003) — retornado pelo PostService, a UI nunca faz o join. */
export interface PostWithDetails extends Post {
  lostDetails?: LostDetails;
  adoptionDetails?: AdoptionDetails;
}

export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  text: string;
  likesCount: number;
  createdAt: Timestamp;
}

/** Notificação in-app (data-model §15). Criada na mesma transação da ação que a origina. */
export interface Notification {
  id: string;
  recipientId: string;
  type: NotificationType;
  actorId?: string;
  postId?: string;
  commentId?: string;
  animalId?: string;
  matchSuggestionId?: string;
  read: boolean;
  createdAt: Timestamp;
}
