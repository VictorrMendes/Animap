import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NotificationType } from '@/constants/enums';
import { EmptyState } from '@/shared/components/EmptyState';
import { Icon } from '@/shared/components/Icon';
import { colors } from '@/theme/tokens';
import type { Notification } from '@/types';

import { NotificationItem } from '../components/NotificationItem';
import { useMarkNotificationsRead, useNotifications } from '../hooks/useNotifications';

export function NotificationsScreen() {
  const router = useRouter();
  const query = useNotifications();
  const markRead = useMarkNotificationsRead();

  const items = query.data?.pages.flatMap((p) => p.items) ?? [];
  const unreadIds = items.filter((n) => !n.read).map((n) => n.id);

  function navigate(n: Notification) {
    if (!n.read) markRead.mutate([n.id]);
    if (n.type === NotificationType.FOLLOW && n.actorId) {
      router.push({ pathname: '/(app)/user/[id]', params: { id: n.actorId } });
    } else if (n.type === NotificationType.ANIMAL_MATCH_SUGGESTION && n.matchSuggestionId) {
      router.push({ pathname: '/(app)/match/[id]', params: { id: n.matchSuggestionId } });
    } else if (n.postId) {
      router.push({ pathname: '/(app)/post/[id]', params: { id: n.postId } });
    }
  }

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-surface">
      <View className="h-[56px] flex-row items-center gap-2 border-b border-divider px-3">
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Icon name="arrow_back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text className="font-bold text-[18px] text-text-primary">Notificações</Text>
        <View className="flex-1" />
        {unreadIds.length > 0 ? (
          <Pressable onPress={() => markRead.mutate(unreadIds)} hitSlop={8}>
            <Text className="font-semibold text-[13px] text-primary">Marcar todas</Text>
          </Pressable>
        ) : null}
      </View>

      {items.length === 0 && !query.isLoading ? (
        <EmptyState icon="favorite_border" title="Sem notificações" message="Curtidas, comentários e seguidores aparecem aqui." />
      ) : (
        <FlashList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <NotificationItem notification={item} onNavigate={navigate} />}
          ItemSeparatorComponent={() => <View className="h-[1px] bg-divider" />}
          onEndReached={() => {
            if (query.hasNextPage && !query.isFetchingNextPage) query.fetchNextPage();
          }}
          onEndReachedThreshold={0.6}
        />
      )}
    </SafeAreaView>
  );
}
