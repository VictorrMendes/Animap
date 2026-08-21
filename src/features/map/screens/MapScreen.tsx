import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import MapView, { type Region, UrlTile } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PostStatus } from '@/constants/enums';
import { useLocation } from '@/shared/hooks/useLocation';
import { Icon } from '@/shared/components/Icon';
import { statusDisplay } from '@/shared/constants/postDisplay';
import { relativeTime } from '@/shared/utils/time';
import { colors } from '@/theme/tokens';
import type { Post } from '@/types';

import { ClusterMarker } from '../components/ClusterMarker';
import { PostMarker } from '../components/PostMarker';
import { clusterPosts, precisionForDelta } from '../cluster';
import { CARTO_TILE_URL, MAX_TILE_Z } from '../constants';
import { useMapPosts } from '../hooks/useMapPosts';

// Seed é em São Paulo; região inicial padrão cobre a área dos posts de exemplo.
const DEFAULT_REGION: Region = {
  latitude: -23.556,
  longitude: -46.695,
  latitudeDelta: 0.06,
  longitudeDelta: 0.06,
};

const FILTERS: { label: string; status: PostStatus | null }[] = [
  { label: 'Todos', status: null },
  { label: 'Perdidos', status: PostStatus.LOST },
  { label: 'Encontrados', status: PostStatus.FOUND },
  { label: 'Adoção', status: PostStatus.ADOPTION },
  { label: 'Rua', status: PostStatus.STREET },
];

function PeekCard({ post, onPress }: { post: Post; onPress: () => void }) {
  const d = statusDisplay[post.status];
  const approximate = post.status === PostStatus.LOST || post.status === PostStatus.FOUND;
  return (
    <Pressable
      onPress={onPress}
      style={{ position: 'absolute', left: 12, right: 12, bottom: 12 }}
      className="flex-row items-center gap-3 rounded-card bg-surface p-3 shadow-lg"
    >
      <Image source={post.photos[0]} style={{ width: 64, height: 64, borderRadius: 14 }} contentFit="cover" />
      <View className="flex-1 gap-1">
        <View className="flex-row items-center gap-2">
          <View style={{ backgroundColor: d.color }} className="flex-row items-center gap-[5px] rounded-chip px-[10px] py-[3px]">
            <Icon name={d.icon} size={13} color={colors.textInverse} />
            <Text className="font-bold text-[11px] text-text-inverse">{d.label}</Text>
          </View>
          <Text className="text-[12px] text-text-secondary">{relativeTime(post.createdAt.toDate())}</Text>
        </View>
        <Text className="font-semibold text-[15px] text-text-primary">{`"${post.nickname}"`}</Text>
        {approximate ? (
          <View className="flex-row items-center gap-1">
            <Icon name="radio_button_checked" size={13} color={colors.textSecondary} />
            <Text className="text-[12px] text-text-secondary">Localização aproximada</Text>
          </View>
        ) : null}
      </View>
      <Icon name="chevron_right" size={22} color={colors.textDisabled} />
    </Pressable>
  );
}

export function MapScreen() {
  const router = useRouter();
  const mapRef = useRef<MapView>(null);
  const { capture } = useLocation();

  const [region, setRegion] = useState<Region>(DEFAULT_REGION);
  const [statusFilter, setStatusFilter] = useState<PostStatus | null>(null);
  const [selected, setSelected] = useState<Post | null>(null);

  const center = { latitude: region.latitude, longitude: region.longitude };
  const radiusM = Math.max(500, region.latitudeDelta * 111000 * 0.6);
  const { data: posts } = useMapPosts(center, radiusM);

  const visible = (posts ?? []).filter((p) => statusFilter === null || p.status === statusFilter);

  async function locate() {
    const loc = await capture();
    if (loc) {
      mapRef.current?.animateToRegion({ ...loc, latitudeDelta: 0.03, longitudeDelta: 0.03 }, 400);
    }
  }

  return (
    <View className="flex-1 bg-background">
      <MapView
        ref={mapRef}
        style={{ flex: 1 }}
        initialRegion={DEFAULT_REGION}
        onRegionChangeComplete={setRegion}
        onPress={() => setSelected(null)}
      >
        <UrlTile urlTemplate={CARTO_TILE_URL} maximumZ={MAX_TILE_Z} />
        {clusterPosts(visible, precisionForDelta(region.latitudeDelta)).map((item) =>
          item.type === 'post' ? (
            <PostMarker key={item.key} post={item.post} onSelect={setSelected} />
          ) : (
            <ClusterMarker
              key={item.key}
              latitude={item.latitude}
              longitude={item.longitude}
              count={item.count}
              onPress={() =>
                mapRef.current?.animateToRegion(
                  {
                    latitude: item.latitude,
                    longitude: item.longitude,
                    latitudeDelta: region.latitudeDelta / 2.5,
                    longitudeDelta: region.longitudeDelta / 2.5,
                  },
                  350,
                )
              }
            />
          ),
        )}
      </MapView>

      {/* Filtros */}
      <SafeAreaView edges={['top']} pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, padding: 12 }}
        >
          {FILTERS.map((f) => {
            const active = statusFilter === f.status;
            const d = f.status !== null ? statusDisplay[f.status] : null;
            return (
              <Pressable
                key={f.label}
                onPress={() => setStatusFilter(f.status)}
                className={`h-[32px] flex-row items-center gap-[5px] rounded-chip border px-[14px] shadow ${
                  active ? 'border-primary bg-primary' : 'border-border bg-surface'
                }`}
              >
                {d ? <Icon name={d.icon} size={16} color={active ? colors.textInverse : d.color} /> : null}
                <Text className={`font-semibold text-[13px] ${active ? 'text-text-inverse' : 'text-text-primary'}`}>
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </SafeAreaView>

      {/* Localizar */}
      <Pressable
        onPress={locate}
        style={{ position: 'absolute', right: 16, bottom: selected ? 108 : 24 }}
        className="h-[52px] w-[52px] items-center justify-center rounded-full border border-border bg-surface shadow-lg"
      >
        <Icon name="my_location" size={24} color={colors.primary} />
      </Pressable>

      {/* Atribuição OSM (obrigatória — ADR-024) */}
      <Text
        style={{ position: 'absolute', left: 6, bottom: 4 }}
        className="text-[10px] text-text-secondary"
      >
        © OpenStreetMap · © CARTO
      </Text>

      {selected ? (
        <PeekCard
          post={selected}
          onPress={() => router.push({ pathname: '/(app)/post/[id]', params: { id: selected.id } })}
        />
      ) : null}
    </View>
  );
}
