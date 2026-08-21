import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useHasUnread } from '@/features/notifications/hooks/useNotifications';
import { PostCard } from '@/features/posts/components/PostCard';
import { EmptyState } from '@/shared/components/EmptyState';
import { Icon } from '@/shared/components/Icon';
import { PostCardSkeleton } from '@/shared/components/Skeleton';
import { colors } from '@/theme/tokens';

import { useFeed } from '../hooks/useFeed';

// AppBar do feed.html: marca "AniMap" + busca + sino (com dot de não lido).
function FeedAppBar() {
  const router = useRouter();
  const { data: hasUnread } = useHasUnread();

  return (
    <View className="h-[56px] flex-row items-center gap-1 border-b border-divider bg-surface px-3">
      <Icon name="pets" size={26} color={colors.primary} />
      <Text className="font-extrabold text-[20px] text-text-primary">
        Ani<Text className="text-primary">Map</Text>
      </Text>
      <View className="flex-1" />
      <Icon name="search" size={24} color={colors.textPrimary} />
      <Pressable onPress={() => router.push('/(app)/notifications')} hitSlop={8} className="ml-2">
        <Icon name="favorite_border" size={24} color={colors.textPrimary} />
        {hasUnread ? (
          <View className="absolute right-[1px] top-[1px] h-[9px] w-[9px] rounded-full border-2 border-surface bg-error" />
        ) : null}
      </Pressable>
    </View>
  );
}

export function FeedScreen() {
  const [geohash, setGeohash] = useState<string | undefined>();
  
  useEffect(() => {
    import('expo-location').then(async (Location) => {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status === Location.PermissionStatus.GRANTED) {
        const pos = await Location.getLastKnownPositionAsync();
        if (pos) {
          import('@/shared/utils/geo').then(({ computeGeohash }) => {
            setGeohash(computeGeohash({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }, 5));
          });
        }
      }
    });
  }, []);

  const {
    data,
    isLoading,
    refetch,
    isRefetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useFeed(geohash);

  const items = data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      <FeedAppBar />

      {isLoading ? (
        <View>
          <PostCardSkeleton />
          <View className="h-2 bg-background" />
          <PostCardSkeleton />
        </View>
      ) : items.length === 0 ? (
        <EmptyState
          icon="pets"
          title="Nada por aqui ainda"
          message="As publicações da comunidade aparecerão aqui."
        />
      ) : (
        <FlashList
          data={items}
          keyExtractor={(item) => item.post.id}
          renderItem={({ item }) => <PostCard post={item.post} author={item.author} />}
          ItemSeparatorComponent={() => <View className="h-2 bg-background" />}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) fetchNextPage();
          }}
          onEndReachedThreshold={0.7}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} />
          }
          ListFooterComponent={isFetchingNextPage ? <PostCardSkeleton /> : null}
        />
      )}
    </SafeAreaView>
  );
}
