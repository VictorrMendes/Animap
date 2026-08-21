import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { View, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AdoptionCard } from '../components/AdoptionCard';
import { EmptyState } from '@/shared/components/EmptyState';
import { PostCardSkeleton } from '@/shared/components/Skeleton';
import { colors } from '@/theme/tokens';
import type { PostWithDetails } from '@/types';
import { useAdoptionPosts } from '../hooks/useAdoptionPosts';

export function AdoptionScreen() {
  const router = useRouter();
  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
    isRefetching,
  } = useAdoptionPosts();

  const posts = data?.pages.flatMap((page) => page.items) || [];

  const handlePress = (postId: string) => {
    router.push({ pathname: '/(app)/post/[id]', params: { id: postId } });
  };

  const renderItem = ({ item }: { item: { post: PostWithDetails; author: any } }) => (
    <View className="flex-1 p-1.5">
      <AdoptionCard post={item.post} author={item.author} onPress={handlePress} />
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
      <SafeAreaView edges={['top']} className="flex-1 bg-background pt-4 flex-row flex-wrap px-2">
        <View className="w-1/2 p-2"><PostCardSkeleton /></View>
        <View className="w-1/2 p-2"><PostCardSkeleton /></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      <FlashList
        data={posts as any}
        renderItem={renderItem as any}
        numColumns={2}
        onEndReached={() => {
          if (hasNextPage) fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={
          <EmptyState
            icon="pets"
            title="Nenhum animal para adoção"
            message="No momento não há animais aguardando um lar."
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
