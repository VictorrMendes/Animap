import { useQuery } from '@tanstack/react-query';

import { UserService } from '../services/UserService';

export function useUser(id: string | undefined) {
  return useQuery({
    queryKey: ['user', id],
    queryFn: () => UserService.getUser(id as string),
    enabled: !!id,
  });
}
