import { useInfiniteQuery } from '@tanstack/react-query';

import { PostService } from '@/features/posts/services/PostService';

export function useUserPosts(userId: string | undefined) {
  return useInfiniteQuery({
    queryKey: ['userPosts', userId],
    queryFn: ({ pageParam }) => PostService.getUserPosts(userId as string, pageParam),
    initialPageParam: null as Awaited<ReturnType<typeof PostService.getUserPosts>>['nextCursor'],
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    enabled: !!userId,
  });
}
