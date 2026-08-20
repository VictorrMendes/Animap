import * as Haptics from 'expo-haptics';
import { Pressable, Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Icon } from '@/shared/components/Icon';
import { colors } from '@/theme/tokens';

import { usePostLike, useTogglePostLike } from '../hooks/useLike';

// Curtir otimista + "pop" do coração (design-system §20: escala 1 → 1.3 → 1).
export function LikeButton({ postId, likesCount }: { postId: string; likesCount: number }) {
  const { data: liked } = usePostLike(postId);
  const toggle = useTogglePostLike(postId);
  const isLiked = liked ?? false;

  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  function onPress() {
    if (!isLiked) {
      scale.value = withSequence(withTiming(1.3, { duration: 120 }), withTiming(1, { duration: 120 }));
    }
    Haptics.selectionAsync().catch(() => undefined);
    toggle.mutate();
  }

  return (
    <Pressable onPress={onPress} hitSlop={6} className="flex-row items-center gap-[5px]">
      <Animated.View style={animatedStyle}>
        <Icon
          name={isLiked ? 'favorite' : 'favorite_border'}
          size={26}
          color={isLiked ? colors.error : colors.textPrimary}
        />
      </Animated.View>
      <Text className="font-semibold text-[14px] text-text-primary">{likesCount}</Text>
    </Pressable>
  );
}
