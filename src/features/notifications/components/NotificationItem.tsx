import { Pressable, Text, View } from 'react-native';

import { NotificationType } from '@/constants/enums';
import { useUser } from '@/features/profile/hooks/useUser';
import { UserAvatar } from '@/shared/components/UserAvatar';
import { relativeTime } from '@/shared/utils/time';
import type { Notification } from '@/types';

const actionText: Record<NotificationType, string> = {
  [NotificationType.LIKE]: 'curtiu sua publicação',
  [NotificationType.COMMENT]: 'comentou sua publicação',
  [NotificationType.FOLLOW]: 'começou a seguir você',
  [NotificationType.ANIMAL_MATCH_SUGGESTION]: 'sugeriu um vínculo de animal',
  [NotificationType.LOST_ALERT]: 'alerta de animal perdido na região',
};

export function NotificationItem({
  notification,
  onNavigate,
}: {
  notification: Notification;
  onNavigate: (n: Notification) => void;
}) {
  const { data: actor } = useUser(notification.actorId);

  return (
    <Pressable
      onPress={() => onNavigate(notification)}
      style={notification.read ? undefined : { backgroundColor: '#EEF6EE' }}
      className="flex-row items-center gap-3 px-4 py-3"
    >
      <UserAvatar uri={actor?.avatarUrl} size={44} verified={actor?.isVerified} />
      <View className="flex-1">
        <Text className="text-[14px] text-text-primary">
          <Text className="font-bold">{actor?.username ?? '…'} </Text>
          {actionText[notification.type]}
        </Text>
        <Text className="mt-[2px] text-[12px] text-text-secondary">
          {relativeTime(notification.createdAt.toDate())}
        </Text>
      </View>
      {notification.read ? null : <View className="h-[9px] w-[9px] rounded-full bg-primary" />}
    </Pressable>
  );
}
