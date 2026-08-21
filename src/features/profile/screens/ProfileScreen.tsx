import { FlashList } from '@shopify/flash-list';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { UserRole } from '@/constants/enums';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { FollowButton } from '@/features/followers/components/FollowButton';
import { Button } from '@/shared/components/Button';
import { EmptyState } from '@/shared/components/EmptyState';
import { Icon } from '@/shared/components/Icon';
import { UserAvatar } from '@/shared/components/UserAvatar';
import { colors, postStatusColor } from '@/theme/tokens';
import type { Post } from '@/types';

import { useUser } from '../hooks/useUser';
import { useUserPosts } from '../hooks/useUserPosts';

const roleLabel: Record<UserRole, string> = {
  [UserRole.USER]: '',
  [UserRole.ONG]: 'Organização verificada',
  [UserRole.VET_CLINIC]: 'Clínica veterinária',
  [UserRole.FOSTER]: 'Lar temporário',
};

function compact(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(n % 1000 >= 100 ? 1 : 0)}k`;
  return String(n);
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View className="items-center">
      <Text className="font-extrabold text-[18px] text-text-primary">{compact(value)}</Text>
      <Text className="text-[12px] text-text-secondary">{label}</Text>
    </View>
  );
}

function GridCell({ post, size, onPress }: { post: Post; size: number; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ width: size, height: size }} className="bg-divider">
      <Image source={post.photos[0]} style={{ width: '100%', height: '100%' }} contentFit="cover" cachePolicy="memory-disk" />
      <View
        style={{ backgroundColor: postStatusColor[post.status] }}
        className="absolute right-[6px] top-[6px] h-5 w-5 items-center justify-center rounded-full"
      >
        <Icon name="pets" size={12} color={colors.textInverse} />
      </View>
    </Pressable>
  );
}

export function ProfileScreen({ userId }: { userId: string }) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { user: currentUser } = useAuth();
  const { data: profile, isLoading } = useUser(userId);
  const postsQuery = useUserPosts(userId);

  const posts = postsQuery.data?.pages.flatMap((p) => p.items) ?? [];
  const isOwn = currentUser?.id === userId;
  const cellSize = Math.floor((width - 4) / 3);

  const header =
    profile != null ? (
      <View>
        <LinearGradient
          colors={[colors.primary, colors.primaryLight]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ height: 120 }}
        >
          <View className="flex-row justify-between px-3 pt-3">
            {router.canGoBack() ? (
              <Pressable onPress={() => router.back()} hitSlop={8}>
                <Icon name="arrow_back" size={24} color={colors.textInverse} />
              </Pressable>
            ) : (
              <View />
            )}
          </View>
        </LinearGradient>

        <View className="-mt-12 px-4">
          <View className="flex-row items-end justify-between">
            <View className="rounded-full border-4 border-surface">
              <UserAvatar uri={profile.avatarUrl} size={96} verified={profile.isVerified} />
            </View>
            <View className="flex-row gap-5 pb-2">
              <Stat value={profile.postsCount} label="Posts" />
              <Stat value={profile.followersCount} label="Seguidores" />
              <Stat value={profile.followingCount} label="Seguindo" />
            </View>
          </View>

          <View className="mt-[10px]">
            <View className="flex-row items-center gap-1">
              <Text className="font-bold text-[18px] text-text-primary">{profile.displayName}</Text>
              {profile.isVerified ? <Icon name="verified" size={18} color={colors.info} /> : null}
            </View>
            <Text className="mt-[2px] text-[12px] text-text-secondary">
              @{profile.username}
              {profile.role !== UserRole.USER ? ` · ${roleLabel[profile.role]}` : ''}
            </Text>
            {profile.bio ? <Text className="mt-[6px] text-[14px] text-text-primary">{profile.bio}</Text> : null}
          </View>

          <View className="mt-[14px] flex-row gap-2">
            {isOwn ? (
              <>
                <View className="flex-1"><Button title="Editar Perfil" variant="secondary" onPress={() => router.push('/user/edit')} /></View>
                <View className="w-[52px]"><Button title="" variant="secondary" icon="settings" onPress={() => router.push('/settings')} /></View>
              </>
            ) : (
              <FollowButton targetId={userId} />
            )}
          </View>
        </View>

        <View className="mt-4 flex-row border-y border-divider">
          <View className="flex-1 items-center border-b-2 border-primary py-3">
            <Icon name="grid_on" size={24} color={colors.primary} />
          </View>
        </View>
      </View>
    ) : null;

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : !profile ? (
        <EmptyState icon="person_off" title="Perfil não encontrado" />
      ) : (
        <FlashList
          data={posts}
          numColumns={3}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <GridCell
              post={item}
              size={cellSize}
              onPress={() => router.push({ pathname: '/(app)/post/[id]', params: { id: item.id } })}
            />
          )}
          ListHeaderComponent={header}
          ListEmptyComponent={
            <Text className="px-4 py-8 text-center text-[13px] text-text-secondary">
              Nenhuma publicação ainda.
            </Text>
          }
          onEndReached={() => {
            if (postsQuery.hasNextPage && !postsQuery.isFetchingNextPage) postsQuery.fetchNextPage();
          }}
          onEndReachedThreshold={0.6}
        />
      )}
    </SafeAreaView>
  );
}
