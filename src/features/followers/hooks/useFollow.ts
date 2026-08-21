import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { User } from '@/types';

import { FollowService } from '../services/FollowService';

export function useIsFollowing(targetId: string) {
  return useQuery({
    queryKey: ['following', targetId],
    queryFn: () => FollowService.isFollowing(targetId),
  });
}

/** Segue/deixa de seguir com update otimista do estado e do followersCount do alvo. */
export function useToggleFollow(targetId: string) {
  const queryClient = useQueryClient();

  function patchFollowers(delta: number): void {
    queryClient.setQueryData<User | null>(['user', targetId], (old) =>
      old ? { ...old, followersCount: old.followersCount + delta } : old,
    );
  }

  return useMutation({
    mutationFn: () => FollowService.toggleFollow(targetId),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['following', targetId] });
      const prev = queryClient.getQueryData<boolean>(['following', targetId]) ?? false;
      const next = !prev;
      queryClient.setQueryData(['following', targetId], next);
      patchFollowers(next ? 1 : -1);
      return { prev, next };
    },
    onError: (_error, _vars, context) => {
      if (!context) return;
      queryClient.setQueryData(['following', targetId], context.prev);
      patchFollowers(context.next ? -1 : 1);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['following', targetId] });
      queryClient.invalidateQueries({ queryKey: ['user', targetId] });
    },
  });
}
