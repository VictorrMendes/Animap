import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { doc, getDoc, type QueryDocumentSnapshot, type DocumentData } from 'firebase/firestore';

import { AnimalStatus, Species } from '@/constants/enums';
import { db } from '@/shared/services/firebase';
import { AnimalTimelineService } from '../services/AnimalTimelineService';

export interface Animal {
  id: string;
  species: Species;
  knownNicknames: string[];
  linkedPosts: string[];
  status: AnimalStatus;
  caseOwnerId: string;
  createdAt: any;
  updatedAt: any;
}

export function useAnimal(animalId: string) {
  return useQuery({
    queryKey: ['animal', animalId],
    queryFn: async () => {
      const snap = await getDoc(doc(db, 'animals', animalId));
      if (!snap.exists()) throw new Error('Animal não encontrado');
      return snap.data() as Animal;
    },
    enabled: !!animalId,
  });
}

export function useAnimalTimeline(animalId: string) {
  return useInfiniteQuery({
    queryKey: ['animalEvents', animalId],
    queryFn: async ({ pageParam }) => {
      return AnimalTimelineService.listEvents(animalId, 20, pageParam as QueryDocumentSnapshot<DocumentData> | null);
    },
    initialPageParam: null as QueryDocumentSnapshot<DocumentData> | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    enabled: !!animalId,
  });
}
