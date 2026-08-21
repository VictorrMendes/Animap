import { useRouter } from 'expo-router';
import { memo } from 'react';
import { Pressable, Text, View } from 'react-native';

import type { Post, User } from '@/types';

import { PostFooter } from './PostFooter';
import { PostHeader } from './PostHeader';
import { PostMedia } from './PostMedia';

// PostCard — item central do Feed (design-system §15). Memoizado (performance.md §2).
// Cabeçalho/legenda abrem o detalhe; a imagem trata duplo-toque (curtir) e toque simples (detalhe).
export const PostCard = memo(function PostCard({ post, author }: { post: Post; author: User }) {
  const router = useRouter();
  const openDetail = () => router.push({ pathname: '/(app)/post/[id]', params: { id: post.id } });

  return (
    <View className="bg-surface">
      <Pressable onPress={openDetail}>
        <PostHeader post={post} author={author} />
      </Pressable>

      <PostMedia post={post} onPress={openDetail} />

      <PostFooter post={post} onCommentPress={openDetail} />

      <Pressable onPress={openDetail}>
        <View className="px-3 pb-1 pt-[2px]">
          <Text className="text-[14px] text-text-primary">
            <Text className="font-bold">{author.username} </Text>
            {post.nickname ? (
              <Text className="font-semibold text-primary-dark">{`"${post.nickname}" `}</Text>
            ) : null}
            <Text>{post.caption}</Text>
          </Text>
        </View>

        {post.commentsCount > 0 ? (
          <View className="px-3 pb-2 pt-[2px]">
            <Text className="text-[13px] text-text-secondary">
              Ver todos os {post.commentsCount} comentários
            </Text>
          </View>
        ) : null}
      </Pressable>
    </View>
  );
});
