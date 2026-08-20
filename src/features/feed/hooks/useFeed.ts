import { useInfiniteQuery } from '@tanstack/react-query';

import { FeedService } from '../services/FeedService';

// Paginação por cursor via useInfiniteQuery (performance.md §3).
export function useFeed() {
  return useInfiniteQuery({
    queryKey: ['feed'],
    queryFn: ({ pageParam }) => FeedService.getPage(pageParam),
    initialPageParam: null as Awaited<ReturnType<typeof FeedService.getPage>>['nextCursor'],
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });
}
