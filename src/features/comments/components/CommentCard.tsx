import { Text, View } from 'react-native';

import { useUser } from '@/features/profile/hooks/useUser';
import { UserAvatar } from '@/shared/components/UserAvatar';
import { relativeTime } from '@/shared/utils/time';
import type { Comment } from '@/types';

// CommentCard (design-system §15 / post-detail.html .comment).
export function CommentCard({ comment }: { comment: Comment }) {
  const { data: author } = useUser(comment.authorId);

  return (
    <View className="flex-row gap-[10px] px-4 py-[10px]">
      <UserAvatar uri={author?.avatarUrl} size={32} verified={author?.isVerified} />
      <View className="flex-1">
        <Text className="text-[13px] text-text-primary">
          <Text className="font-bold">{author?.username ?? '…'} </Text>
          {comment.text}
        </Text>
        <Text className="mt-[3px] text-[12px] text-text-secondary">
          {relativeTime(comment.createdAt.toDate())}
        </Text>
      </View>
    </View>
  );
}
