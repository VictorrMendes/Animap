import { useMutation, useQueryClient } from '@tanstack/react-query';

import { PostService, type CreatePostInput } from '../services/PostService';

// Cria o Post e invalida o Feed (o novo Post aparece ao voltar/refazer a query).
export function useCreatePost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePostInput) => PostService.createPost(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feed'] });
    },
  });
}
