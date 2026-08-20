/**
 * Id determinístico do follow: `{followerId}_{followingId}` (data-model.md §13).
 * Garante idempotência/unicidade sem índice composto.
 */
export function followId(followerId: string, followingId: string): string {
  return `${followerId}_${followingId}`;
}
