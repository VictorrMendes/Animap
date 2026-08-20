import { Pressable, Text } from 'react-native';

import { Icon } from '@/shared/components/Icon';
import { colors } from '@/theme/tokens';

import { useIsFollowing, useToggleFollow } from '../hooks/useFollow';

// FollowButton (design-system §16): "Seguir" (primary) / "Seguindo" (contorno).
export function FollowButton({ targetId }: { targetId: string }) {
  const { data: following } = useIsFollowing(targetId);
  const toggle = useToggleFollow(targetId);
  const isFollowing = following ?? false;

  return (
    <Pressable
      onPress={() => toggle.mutate()}
      className={`h-[52px] flex-1 flex-row items-center justify-center gap-2 rounded-btn ${
        isFollowing ? 'border-[1.5px] border-border bg-transparent' : 'bg-primary'
      }`}
    >
      <Icon
        name={isFollowing ? 'check' : 'person_add'}
        size={20}
        color={isFollowing ? colors.textPrimary : colors.textInverse}
      />
      <Text
        className={`font-semibold text-[15px] ${isFollowing ? 'text-text-primary' : 'text-text-inverse'}`}
      >
        {isFollowing ? 'Seguindo' : 'Seguir'}
      </Text>
    </Pressable>
  );
}
