/**
 * GeoService — utilitários geográficos puros (ADR-014 geohash precisão 9; ADR-009 ofuscação).
 * Sem dependência de Firebase/RN para ser testável de forma isolada. Os Services convertem
 * para GeoPoint ao persistir.
 */
import { distanceBetween, geohashForLocation } from 'geofire-common';

export interface GeoLocation {
  latitude: number;
  longitude: number;
}

export const GEOHASH_PRECISION = 9;

const EARTH_RADIUS_M = 6_371_000;
const OBFUSCATION_MIN_M = 100;
const OBFUSCATION_MAX_M = 300;

/** Geohash na precisão oficial do projeto (9 caracteres). */
export function computeGeohash(
  location: GeoLocation,
  precision: number = GEOHASH_PRECISION,
): string {
  return geohashForLocation([location.latitude, location.longitude], precision);
}

/** Distância entre dois pontos em metros. */
export function distanceBetweenMeters(a: GeoLocation, b: GeoLocation): number {
  return distanceBetween([a.latitude, a.longitude], [b.latitude, b.longitude]) * 1000;
}

/**
 * Ofusca uma localização com deslocamento aleatório de 100–300m (ADR-009), aplicado no
 * cliente antes de salvar Posts com status LOST/FOUND. `rng` injetável torna a função
 * determinística em teste; em produção usa Math.random (offset é calculado uma vez e persistido).
 */
export function obfuscateLocation(
  location: GeoLocation,
  rng: () => number = Math.random,
): GeoLocation {
  const distance = OBFUSCATION_MIN_M + rng() * (OBFUSCATION_MAX_M - OBFUSCATION_MIN_M);
  const bearing = rng() * 2 * Math.PI;

  const latRad = (location.latitude * Math.PI) / 180;

  const deltaLat = (distance * Math.cos(bearing)) / EARTH_RADIUS_M;
  const deltaLng =
    (distance * Math.sin(bearing)) / (EARTH_RADIUS_M * Math.cos(latRad));

  return {
    latitude: location.latitude + (deltaLat * 180) / Math.PI,
    longitude: location.longitude + (deltaLng * 180) / Math.PI,
  };
}
