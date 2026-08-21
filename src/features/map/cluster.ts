/**
 * Clusterização client-side por prefixo de geohash (performance.md §6). Sem lib nativa —
 * roda no Expo Go. A precisão do prefixo aumenta conforme o zoom (região menor = grupos mais finos).
 */
import type { Post } from '@/types';

export type MapItem =
  | { type: 'post'; key: string; post: Post }
  | {
      type: 'cluster';
      key: string;
      latitude: number;
      longitude: number;
      count: number;
      posts: Post[];
    };

/** Comprimento do prefixo de geohash usado para agrupar, derivado do zoom (latitudeDelta). */
export function precisionForDelta(latitudeDelta: number): number {
  if (latitudeDelta > 0.5) return 3;
  if (latitudeDelta > 0.15) return 4;
  if (latitudeDelta > 0.04) return 5;
  if (latitudeDelta > 0.012) return 6;
  if (latitudeDelta > 0.003) return 7;
  return 9; // bem de perto: praticamente sem agrupamento
}

export function clusterPosts(posts: Post[], precision: number): MapItem[] {
  const groups = new Map<string, Post[]>();
  for (const p of posts) {
    if (!p.location) continue;
    const prefix = (p.geohash ?? '').slice(0, precision) || p.id;
    const arr = groups.get(prefix);
    if (arr) arr.push(p);
    else groups.set(prefix, [p]);
  }

  const items: MapItem[] = [];
  for (const [prefix, arr] of groups) {
    const first = arr[0];
    if (!first?.location) continue;

    if (arr.length === 1) {
      items.push({ type: 'post', key: first.id, post: first });
      continue;
    }

    let lat = 0;
    let lng = 0;
    for (const p of arr) {
      lat += p.location!.latitude;
      lng += p.location!.longitude;
    }
    items.push({
      type: 'cluster',
      key: `c_${prefix}`,
      latitude: lat / arr.length,
      longitude: lng / arr.length,
      count: arr.length,
      posts: arr,
    });
  }
  return items;
}
