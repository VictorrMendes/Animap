import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { doc, getDoc } from 'firebase/firestore';

import type { MatchSuggestionStatus } from '@/constants/enums';
import { db } from '@/shared/services/firebase';
import type { Post } from '@/types';

import { AnimalMatchingService } from '../services/AnimalMatchingService';
import type { MatchSuggestion } from '../types';

export interface MatchSuggestionView {
  match: MatchSuggestion;
  postA?: Post;
  postB?: Post;
}

/** Carrega a sugestão + os dois Posts do par (para o MatchSuggestionCard). */
export function useMatchSuggestion(id: string) {
  return useQuery<MatchSuggestionView | null>({
    queryKey: ['matchSuggestion', id],
    queryFn: async () => {
      const snap = await getDoc(doc(db, 'matchSuggestions', id));
      if (!snap.exists()) return null;

      const match = snap.data() as MatchSuggestion;
      const [a, b] = await Promise.all([
        getDoc(doc(db, 'posts', match.postAId)),
        getDoc(doc(db, 'posts', match.postBId)),
      ]);
      return {
        match,
        postA: a.exists() ? (a.data() as Post) : undefined,
        postB: b.exists() ? (b.data() as Post) : undefined,
      };
    },
  });
}

/** Resolve o match (só o caseOwnerId consegue — validado pelo service + rules). */
export function useResolveMatch(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (decision: MatchSuggestionStatus) => AnimalMatchingService.resolveMatch(id, decision),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['matchSuggestion', id] });
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}
