import { useQuery } from '@tanstack/react-query';

import { PostService } from '../services/PostService';

// Carrega o Post já combinado com lostDetails/adoptionDetails (ADR-003) sob demanda.
export function usePost(id: string) {
  return useQuery({
    queryKey: ['post', id],
    queryFn: () => PostService.getPost(id),
    enabled: !!id,
  });
}
