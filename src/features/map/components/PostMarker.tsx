import { useState } from 'react';
import { View } from 'react-native';
import { Marker } from 'react-native-maps';
import Svg, { Circle, Polygon, Text as SvgText } from 'react-native-svg';

import { speciesDisplay } from '@/shared/constants/postDisplay';
import { postStatusColor } from '@/theme/tokens';
import type { Post } from '@/types';

// Plano C: o pino é um ÚNICO SVG (teardrop colorido por status + emoji da espécie). Como é um
// só drawable, o Android captura o bitmap inteiro — resolve o clipping que cortava o pino/emoji.
export function PostMarker({ post, onSelect }: { post: Post; onSelect: (post: Post) => void }) {
  const [tracks, setTracks] = useState(true);

  if (!post.location) return null;

  const color = postStatusColor[post.status];
  const emoji = speciesDisplay[post.species].emoji;

  return (
    <Marker
      coordinate={{ latitude: post.location.latitude, longitude: post.location.longitude }}
      anchor={{ x: 0.5, y: 1 }}
      tracksViewChanges={tracks}
      onPress={() => onSelect(post)}
    >
      <View onLayout={() => setTimeout(() => setTracks(false), 500)}>
        <Svg width={48} height={60}>
          {/* ponta */}
          <Polygon points="15,34 33,34 24,56" fill={color} />
          {/* cabeça */}
          <Circle cx={24} cy={22} r={18} fill={color} stroke="#ffffff" strokeWidth={3} />
          {/* emoji da espécie */}
          <SvgText x={24} y={29} fontSize={20} textAnchor="middle">
            {emoji}
          </SvgText>
        </Svg>
      </View>
    </Marker>
  );
}
