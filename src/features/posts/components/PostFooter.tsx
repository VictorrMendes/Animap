import { Text, View } from 'react-native';

import { LikeButton } from '@/features/likes/components/LikeButton';
import { Icon } from '@/shared/components/Icon';
import { colors } from '@/theme/tokens';
import type { Post } from '@/types';

// Rodapé de ações (feed.html .post-footer). Curtir é funcional (otimista); comentar abre o
// detalhe (o card inteiro já navega); salvar/compartilhar entram em ciclo futuro.
export function PostFooter({ post }: { post: Post }) {
  return (
    <View className="flex-row items-center gap-3 px-3 pb-1 pt-[10px]">
      <LikeButton postId={post.id} likesCount={post.likesCount} />
      <View className="flex-row items-center gap-[5px]">
        <Icon name="chat_bubble_outline" size={26} color={colors.textPrimary} />
        <Text className="font-semibold text-[14px] text-text-primary">{post.commentsCount}</Text>
      </View>
      <Icon name="send" size={26} color={colors.textPrimary} />
      <View className="flex-1" />
      <Icon name="bookmark_border" size={26} color={colors.textPrimary} />
    </View>
  );
}
