import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { doc, getDoc } from 'firebase/firestore';

import { db } from '@/shared/services/firebase';

import { AnimalTimelineService } from '../services/AnimalTimelineService';
import type { Animal } from '../types';

/** Animal consolidado (data-model §9). */
export function useAnimal(id: string) {
  return useQuery<Animal | null>({
    queryKey: ['animal', id],
    queryFn: async () => {
      const snap = await getDoc(doc(db, 'animals', id));
      return snap.exists() ? (snap.data() as Animal) : null;
    },
  });
}

/** Timeline paginada por cursor (ADR-004 / performance.md — nunca carrega tudo de uma vez). */
export function useAnimalTimeline(id: string) {
  return useInfiniteQuery({
    queryKey: ['animalTimeline', id],
    queryFn: ({ pageParam }) => AnimalTimelineService.listEvents(id, 20, pageParam ?? null),
    initialPageParam: null as Parameters<typeof AnimalTimelineService.listEvents>[2],
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}
