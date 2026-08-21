import { useInfiniteQuery } from '@tanstack/react-query';
import { AdoptionService } from '../services/AdoptionService';

export function useAdoptionPosts(geohashPrefix?: string) {
  return useInfiniteQuery({
    queryKey: ['adoptionPosts', geohashPrefix],
    queryFn: async ({ pageParam }: any) => {
      return AdoptionService.listAdoption(geohashPrefix, pageParam, 20);
    },
    initialPageParam: null as any,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });
}
