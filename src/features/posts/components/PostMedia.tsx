import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { PostStatus } from '@/constants/enums';
import { usePostLike, useTogglePostLike } from '@/features/likes/hooks/useLike';
import { Icon } from '@/shared/components/Icon';
import { SpeciesChip } from '@/shared/components/SpeciesChip';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { colors } from '@/theme/tokens';
import type { Post } from '@/types';

// Mídia do PostCard (feed.html .post-media): aspect 4/5, overlays, carrossel + dots.
// Duplo-toque curte (design-system §16/§20); toque simples navega (onPress).
export function PostMedia({ post, onPress }: { post: Post; onPress?: () => void }) {
  const { width } = useWindowDimensions();
  const height = width * 1.25; // aspect-ratio 4/5
  const [index, setIndex] = useState(0);

  const { data: liked } = usePostLike(post.id);
  const toggle = useTogglePostLike(post.id);

  const heart = useSharedValue(0);
  const heartStyle = useAnimatedStyle(() => ({
    opacity: heart.value,
    transform: [{ scale: heart.value }],
  }));

  const isApproximate = post.status === PostStatus.LOST || post.status === PostStatus.FOUND;
  const photos = post.photos;

  function likeFromDoubleTap() {
    // Duplo-toque só curte (nunca descurte — padrão Instagram).
    if (!(liked ?? false)) toggle.mutate();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    heart.value = withSequence(
      withTiming(1, { duration: 150 }),
      withDelay(350, withTiming(0, { duration: 250 })),
    );
  }

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .maxDuration(250)
    .onEnd(() => runOnJS(likeFromDoubleTap)());

  const singleTap = Gesture.Tap()
    .numberOfTaps(1)
    .onEnd(() => {
      if (onPress) runOnJS(onPress)();
    });

  const gesture = Gesture.Exclusive(doubleTap, singleTap);

  return (
    <GestureDetector gesture={gesture}>
      <View style={{ width, height }} className="bg-divider">
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        >
          {photos.map((uri, i) => (
            <Image
              key={`${post.id}-${i}`}
              source={uri}
              style={{ width, height }}
              contentFit="cover"
              cachePolicy="memory-disk"
              transition={150}
            />
          ))}
        </ScrollView>

        <View className="absolute left-3 top-3">
          <StatusBadge status={post.status} />
        </View>
        <View className="absolute right-3 top-3">
          <SpeciesChip species={post.species} />
        </View>

        {isApproximate ? (
          <View
            style={{ backgroundColor: 'rgba(13,15,20,0.66)' }}
            className="absolute bottom-3 left-3 flex-row items-center gap-1 rounded-chip px-[9px] py-[5px]"
          >
            <Icon name="radio_button_checked" size={14} color={colors.textInverse} />
            <Text className="font-semibold text-[11px] text-text-inverse">Localização aproximada</Text>
          </View>
        ) : null}

        {photos.length > 1 ? (
          <View className="absolute bottom-3 w-full flex-row justify-center gap-[5px]">
            {photos.map((_, i) => (
              <View
                key={`dot-${post.id}-${i}`}
                style={{ opacity: i === index ? 1 : 0.55 }}
                className="h-[6px] w-[6px] rounded-full bg-white"
              />
            ))}
          </View>
        ) : null}

        {/* Coração grande do duplo-toque */}
        <Animated.View
          pointerEvents="none"
          style={[
            { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
            heartStyle,
          ]}
        >
          <Icon name="favorite" size={96} color={colors.textInverse} />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}
