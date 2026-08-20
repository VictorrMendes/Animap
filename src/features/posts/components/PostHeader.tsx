import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { Icon } from '@/shared/components/Icon';
import { LocationBadge } from '@/shared/components/LocationBadge';
import { UserAvatar } from '@/shared/components/UserAvatar';
import { relativeTime } from '@/shared/utils/time';
import { colors } from '@/theme/tokens';
import type { Post, User } from '@/types';

// Cabeçalho do PostCard (design-system §15 / feed.html .post-header).
// `locationName` (bairro/cidade) depende de reverse-geocoding — fora do data-model atual; omitido no MVP.
export function PostHeader({
  post,
  author,
  locationName,
}: {
  post: Post;
  author: User;
  locationName?: string;
}) {
  const router = useRouter();
  const openProfile = () =>
    router.push({ pathname: '/(app)/user/[id]', params: { id: author.id } });

  return (
    <View className="flex-row items-center gap-2 px-3 py-[10px]">
      <Pressable onPress={openProfile} className="flex-row items-center gap-2">
        <UserAvatar uri={author.avatarUrl} size={40} verified={author.isVerified} />

        <View>
          <View className="flex-row items-center gap-1">
            <Text className="font-bold text-[14px] text-text-primary">{author.username}</Text>
            {author.isVerified ? <Icon name="verified" size={15} color={colors.info} /> : null}
          </View>
          <View className="flex-row items-center gap-[6px]">
            {locationName ? (
              <>
                <LocationBadge label={locationName} />
                <View className="h-[3px] w-[3px] rounded-full bg-text-disabled" />
              </>
            ) : null}
            <Text className="text-[12px] text-text-secondary">{relativeTime(post.createdAt.toDate())}</Text>
          </View>
        </View>
      </Pressable>

      <View className="flex-1" />
      <Pressable hitSlop={8} accessibilityRole="button">
        <Icon name="more_horiz" size={24} color={colors.textPrimary} />
      </Pressable>
    </View>
  );
}
