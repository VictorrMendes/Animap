/**
 * Lógica pura da criação de Post — resolução de localização por status (ADR-009).
 * Isolada do Firebase para ser testável (TDD).
 */
import { PostStatus, LocationVisibility } from '@/constants/enums';
import { computeGeohash, obfuscateLocation, type GeoLocation } from '@/shared/utils/geo';

export interface ResolvedLocation {
  latitude: number;
  longitude: number;
  geohash: string;
}

/**
 * Retorna a localização a ser persistida:
 * - STREET/ADOPTION: exata (ou oculta se HIDDEN);
 * - LOST/FOUND: ofuscada 100–300m (ADR-009);
 * - sem localização capturada ou HIDDEN: null (publica sem geo).
 * O geohash é sempre derivado da coordenada já resolvida (ADR-014).
 */
export function resolvePostLocation(
  status: PostStatus,
  location: GeoLocation | null,
  visibility: LocationVisibility = LocationVisibility.APPROXIMATE,
  rng: () => number = Math.random,
): ResolvedLocation | null {
  if (!location) return null;
  if (visibility === LocationVisibility.HIDDEN) return null;

  const isSensitive = status === PostStatus.LOST || status === PostStatus.FOUND;
  const resolved = isSensitive ? obfuscateLocation(location, rng) : location;

  return {
    latitude: resolved.latitude,
    longitude: resolved.longitude,
    geohash: computeGeohash(resolved),
  };
}
