import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { NotificationService } from '../services/NotificationService';

export function useNotifications() {
  return useInfiniteQuery({
    queryKey: ['notifications'],
    queryFn: ({ pageParam }) => NotificationService.list(pageParam),
    initialPageParam: null as Awaited<ReturnType<typeof NotificationService.list>>['nextCursor'],
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });
}

/** Indicador de não-lidas para o sino do Feed. */
export function useHasUnread() {
  return useQuery({
    queryKey: ['notifications', 'unread'],
    queryFn: () => NotificationService.hasUnread(),
    staleTime: 30_000,
  });
}

export function useMarkNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => NotificationService.markManyAsRead(ids),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}
