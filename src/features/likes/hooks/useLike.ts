import {
  type InfiniteData,
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import type { FeedPage } from '@/features/feed/services/FeedService';
import type { PostWithDetails } from '@/types';

import { LikeService } from '../services/LikeService';

// Ajusta o likesCount do Post nos caches do Feed e do detalhe (update otimista — performance.md §2).
function patchLikesCount(queryClient: QueryClient, postId: string, delta: number): void {
  // 1. Atualiza FeedPages (feed principal, perdidos e adoção) que são infinite queries
  const updateFeedPage = (old: InfiniteData<FeedPage> | undefined) => {
    if (!old) return old;
    return {
      ...old,
      pages: old.pages.map((page) => ({
        ...page,
        items: page.items.map((item) =>
          item.post.id === postId
            ? { ...item, post: { ...item.post, likesCount: item.post.likesCount + delta } }
            : item
        ),
      })),
    };
  };

  queryClient.setQueriesData<InfiniteData<FeedPage>>({ queryKey: ['feed'] }, updateFeedPage);
  queryClient.setQueriesData<InfiniteData<FeedPage>>({ queryKey: ['lostPosts'] }, updateFeedPage);
  queryClient.setQueriesData<InfiniteData<FeedPage>>({ queryKey: ['adoptionPosts'] }, updateFeedPage);
  queryClient.setQueryData<PostWithDetails | null>(['post', postId], (old) =>
    old ? { ...old, likesCount: old.likesCount + delta } : old,
  );
}

/** Estado de curtida do Post para o usuário atual. */
export function usePostLike(postId: string) {
  return useQuery({
    queryKey: ['like', postId],
    queryFn: () => LikeService.isPostLiked(postId),
  });
}

/** Alterna a curtida com update otimista (coração + contador na hora), revertendo em erro. */
export function useTogglePostLike(postId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => LikeService.togglePostLike(postId),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['like', postId] });
      const prevLiked = queryClient.getQueryData<boolean>(['like', postId]) ?? false;
      const nextLiked = !prevLiked;
      queryClient.setQueryData(['like', postId], nextLiked);
      patchLikesCount(queryClient, postId, nextLiked ? 1 : -1);
      return { prevLiked, nextLiked };
    },
    onError: (_err, _vars, context) => {
      if (!context) return;
      queryClient.setQueryData(['like', postId], context.prevLiked);
      patchLikesCount(queryClient, postId, context.nextLiked ? -1 : 1);
    },
  });
}
