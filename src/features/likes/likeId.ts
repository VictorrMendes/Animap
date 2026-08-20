import type { LikeTargetType } from '@/constants/enums';

/**
 * Id determinístico do like: `{userId}_{targetType}_{targetId}` (data-model.md §12).
 * A existência do documento garante idempotência/unicidade sem índice composto.
 */
export function likeId(userId: string, targetType: LikeTargetType, targetId: string): string {
  return `${userId}_${targetType}_${targetId}`;
}
