import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

// Bloco de carregamento pulsante (design-system §21). Usado no Skeleton de PostCard do Feed.
export function Skeleton({
  width,
  height,
  radius = 8,
}: {
  width?: number | `${number}%`;
  height: number;
  radius?: number;
}) {
  const opacity = useSharedValue(0.5);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(1, { duration: 700 }), -1, true);
  }, [opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={[{ width: width ?? '100%', height, borderRadius: radius }, style]}
      className="bg-divider"
    />
  );
}

// Skeleton aproximado de um PostCard (header + mídia + rodapé).
export function PostCardSkeleton() {
  return (
    <View className="gap-3 bg-surface pb-3">
      <View className="flex-row items-center gap-2 px-3 pt-[10px]">
        <Skeleton width={40} height={40} radius={999} />
        <View className="gap-1">
          <Skeleton width={120} height={12} />
          <Skeleton width={80} height={10} />
        </View>
      </View>
      <Skeleton height={360} radius={0} />
      <View className="px-3">
        <Skeleton width={160} height={14} />
      </View>
    </View>
  );
}
