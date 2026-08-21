import { doc, getDoc, serverTimestamp, type Transaction, type Timestamp } from 'firebase/firestore';

import { db } from '@/shared/services/firebase';

export type RateLimitAction = 'posts' | 'comments' | 'likes' | 'follows';

interface RateLimitWindow {
  windowStart: Timestamp;
  count: number;
}

export interface RateLimitsDoc {
  posts?: RateLimitWindow;
  comments?: RateLimitWindow;
  likes?: RateLimitWindow;
  follows?: RateLimitWindow;
}

const LIMITS: Record<RateLimitAction, { maxCount: number; windowMs: number; errorMessage: string }> = {
  posts: { maxCount: 10, windowMs: 60 * 60 * 1000, errorMessage: 'Limite de posts por hora atingido.' }, // 10 posts/h
  comments: { maxCount: 30, windowMs: 60 * 60 * 1000, errorMessage: 'Limite de comentários por hora atingido.' }, // 30 comments/h
  likes: { maxCount: 60, windowMs: 60 * 1000, errorMessage: 'Limite de curtidas por minuto atingido.' }, // 60 likes/min
  follows: { maxCount: 100, windowMs: 24 * 60 * 60 * 1000, errorMessage: 'Limite de follows por dia atingido.' }, // 100 follows/day
};

export const RateLimitService = {
  /**
   * Soft check before starting the transaction. Throws if the limit is reached.
   */
  async checkLimit(userId: string, action: RateLimitAction): Promise<void> {
    const snap = await getDoc(doc(db, 'rateLimits', userId));
    if (!snap.exists()) return;

    const data = snap.data() as RateLimitsDoc;
    const window = data[action];
    if (!window) return;

    const limitConfig = LIMITS[action];
    const now = Date.now();
    const windowStartMs = window.windowStart && typeof window.windowStart.toMillis === 'function' 
      ? window.windowStart.toMillis() 
      : now; // if it's pending serverTimestamp, treat as now

    if (now - windowStartMs < limitConfig.windowMs) {
      if (window.count >= limitConfig.maxCount) {
        throw new Error(limitConfig.errorMessage);
      }
    }
  },

  /**
   * Must be called inside the action's transaction to increment the rate limit count.
   */
  async applyLimitTx(tx: Transaction, userId: string, action: RateLimitAction): Promise<void> {
    const ref = doc(db, 'rateLimits', userId);
    const snap = await tx.get(ref);
    
    let windowStart = serverTimestamp();
    let count = 1;

    if (snap.exists()) {
      const data = snap.data() as RateLimitsDoc;
      const window = data[action];
      if (window) {
        const limitConfig = LIMITS[action];
        const now = Date.now();
        const windowStartMs = window.windowStart && typeof window.windowStart.toMillis === 'function' 
          ? window.windowStart.toMillis() 
          : now;

        if (now - windowStartMs < limitConfig.windowMs) {
          if (window.count >= limitConfig.maxCount) {
            throw new Error(limitConfig.errorMessage);
          }
          // Same window, increment count
          windowStart = window.windowStart;
          count = window.count + 1;
        }
      }
    }
    
    tx.set(ref, { [action]: { windowStart, count } }, { merge: true });
  }
};
