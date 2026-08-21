import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';

import { Card } from '@/shared/components/Card';
import { Icon } from '@/shared/components/Icon';
import { relativeTime } from '@/shared/utils/time';
import { colors } from '@/theme/tokens';
import type { PostWithDetails, User } from '@/types';

interface Props {
  post: PostWithDetails;
  author: User;
  onPress: (postId: string) => void;
}

export function AdoptionCard({ post, author, onPress }: Props) {
  const details = post.adoptionDetails;
  
  return (
    <Pressable onPress={() => onPress(post.id)}>
      <Card>
        <View className="mb-2 flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <Image
              source={author.avatarUrl || 'https://via.placeholder.com/150'}
              style={{ width: 20, height: 20, borderRadius: 10 }}
            />
            <Text className="font-semibold text-[11px] text-text-secondary" numberOfLines={1}>
              {author.username}
            </Text>
          </View>
        </View>

        <Image
          source={post.photos[0]}
          style={{ width: '100%', aspectRatio: 1, borderRadius: 12, marginBottom: 8 }}
          contentFit="cover"
        />

        <Text className="font-bold text-[14px] text-text-primary mb-1" numberOfLines={1}>
          {post.nickname || 'Sem nome'}
        </Text>
        
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-1">
            <Icon name="pets" size={12} color={colors.textSecondary} />
            <Text className="text-[11px] text-text-secondary">
              {post.species === 'DOG' ? 'Cão' : post.species === 'CAT' ? 'Gato' : 'Outro'}
            </Text>
          </View>
          <Text className="text-[10px] text-text-disabled">{relativeTime(post.createdAt.toDate())}</Text>
        </View>

        {details && (
          <View className="mt-2 flex-row flex-wrap gap-1">
            {details.neutered && (
              <View className="rounded bg-primary/10 px-1 py-0.5">
                <Text className="text-[9px] font-semibold text-primary">Castrado</Text>
              </View>
            )}
            {details.vaccinated && (
              <View className="rounded bg-primary/10 px-1 py-0.5">
                <Text className="text-[9px] font-semibold text-primary">Vacinado</Text>
              </View>
            )}
          </View>
        )}
      </Card>
    </Pressable>
  );
}
