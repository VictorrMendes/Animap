import { useInfiniteQuery } from '@tanstack/react-query';
import { LostService } from '../services/LostService';

export function useLostPosts(geohashPrefix?: string) {
  return useInfiniteQuery({
    queryKey: ['lostPosts', geohashPrefix],
    queryFn: async ({ pageParam }: any) => {
      return LostService.listLost(geohashPrefix, pageParam, 20);
    },
    initialPageParam: null as any,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });
}
