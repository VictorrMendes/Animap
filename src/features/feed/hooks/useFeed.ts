import { useInfiniteQuery } from '@tanstack/react-query';

import { FeedService } from '../services/FeedService';

// Paginação por cursor via useInfiniteQuery (performance.md §3).
export function useFeed(geohash?: string) {
  return useInfiniteQuery({
    queryKey: ['feed', geohash],
    queryFn: ({ pageParam }) => FeedService.getPage(pageParam, undefined, geohash),
    initialPageParam: null as Awaited<ReturnType<typeof FeedService.getPage>>['nextCursor'],
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });
}
