/**
 * MapService — geoqueries para o mapa (services.md §5 / ADR-014). Busca Posts por bounding box
 * usando geohash (geofire-common), limitada à área visível (performance.md §6).
 * Posts sem localização (ex.: adoção HIDDEN) não entram no mapa.
 */
import { collection, endAt, getDocs, orderBy, query, startAt } from 'firebase/firestore';
import { geohashQueryBounds } from 'geofire-common';

import { db } from '@/shared/services/firebase';
import { distanceBetweenMeters, type GeoLocation } from '@/shared/utils/geo';
import type { Post } from '@/types';

const MAX_RESULTS = 200;

export const MapService = {
  async getPostsInBounds(center: GeoLocation, radiusM: number): Promise<Post[]> {
    const bounds = geohashQueryBounds([center.latitude, center.longitude], radiusM);

    const snapshots = await Promise.all(
      bounds.map((b) =>
        getDocs(query(collection(db, 'posts'), orderBy('geohash'), startAt(b[0]), endAt(b[1]))),
      ),
    );

    const seen = new Set<string>();
    const posts: Post[] = [];
    for (const snap of snapshots) {
      for (const d of snap.docs) {
        const post = d.data() as Post;
        if (seen.has(post.id) || !post.location) continue;
        // O geohash tem falsos positivos nas bordas — filtra pela distância real.
        const distance = distanceBetweenMeters(center, {
          latitude: post.location.latitude,
          longitude: post.location.longitude,
        });
        if (distance <= radiusM) {
          seen.add(post.id);
          posts.push(post);
        }
      }
      if (posts.length >= MAX_RESULTS) break;
    }
    return posts;
  },
};
