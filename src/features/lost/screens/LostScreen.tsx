import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { View, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PostCard } from '@/features/posts/components/PostCard';
import { EmptyState } from '@/shared/components/EmptyState';
import { PostCardSkeleton } from '@/shared/components/Skeleton';
import { colors } from '@/theme/tokens';
import type { PostWithDetails } from '@/types';
import { useLostPosts } from '../hooks/useLostPosts';

export function LostScreen() {
  const router = useRouter();
  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
    isRefetching,
  } = useLostPosts();

  const posts = data?.pages.flatMap((page) => page.items) || [];

  const handlePress = (postId: string) => {
    router.push({ pathname: '/(app)/post/[id]', params: { id: postId } });
  };

  const renderItem = ({ item }: { item: { post: PostWithDetails; author: any } }) => (
    <View className="px-4 py-2">
      <PostCard post={item.post} author={item.author} />
    </View>
  );

  const renderFooter = () => {
    if (!isFetchingNextPage) return null;
    return (
      <View className="py-4">
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView edges={['top']} className="flex-1 bg-background pt-4">
        <PostCardSkeleton />
        <PostCardSkeleton />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      <FlashList
        data={posts as any}
        renderItem={renderItem as any}
        onEndReached={() => {
          if (hasNextPage) fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={
          <EmptyState
            icon="search"
            title="Nenhum animal"
            message="Não há animais perdidos ou encontrados no momento."
          />
        }
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      />
    </SafeAreaView>
  );
}
