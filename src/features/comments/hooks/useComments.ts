import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { CommentService } from '../services/CommentService';

export function useComments(postId: string) {
  return useInfiniteQuery({
    queryKey: ['comments', postId],
    queryFn: ({ pageParam }) => CommentService.listComments(postId, pageParam),
    initialPageParam: null as Awaited<ReturnType<typeof CommentService.listComments>>['nextCursor'],
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    enabled: !!postId,
  });
}

export function useAddComment(postId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (text: string) => CommentService.addComment(postId, text),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', postId] });
      queryClient.invalidateQueries({ queryKey: ['post', postId] });
    },
  });
}
