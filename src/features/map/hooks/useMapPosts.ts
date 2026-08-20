import { keepPreviousData, useQuery } from '@tanstack/react-query';

import type { GeoLocation } from '@/shared/utils/geo';

import { MapService } from '../services/MapService';

// Busca Posts na região atual. A chave é arredondada para não refazer a query a cada pixel do pan.
export function useMapPosts(center: GeoLocation, radiusM: number) {
  const latKey = center.latitude.toFixed(3);
  const lngKey = center.longitude.toFixed(3);
  const radiusKey = Math.round(radiusM / 500) * 500;

  return useQuery({
    queryKey: ['map', latKey, lngKey, radiusKey],
    queryFn: () => MapService.getPostsInBounds(center, radiusM),
    placeholderData: keepPreviousData,
  });
}
