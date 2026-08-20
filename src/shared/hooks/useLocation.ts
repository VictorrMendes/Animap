import * as Location from 'expo-location';
import { useState } from 'react';

import type { GeoLocation } from '@/shared/utils/geo';

/**
 * Captura a localização atual (expo-location) mediante permissão.
 * Retorna null se a permissão for negada — a publicação segue sem localização (best-effort).
 */
export function useLocation() {
  const [loading, setLoading] = useState(false);

  async function capture(): Promise<GeoLocation | null> {
    setLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== Location.PermissionStatus.GRANTED) return null;
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      return { latitude: position.coords.latitude, longitude: position.coords.longitude };
    } finally {
      setLoading(false);
    }
  }

  return { capture, loading };
}
