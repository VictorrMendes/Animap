import { useState } from 'react';
import { Text, View, Platform } from 'react-native';
import { Marker } from 'react-native-maps';
import Svg, { Path, Circle } from 'react-native-svg';

import { PostStatus } from '@/constants/enums';
import { speciesDisplay } from '@/shared/constants/postDisplay';
import { postStatusColor } from '@/theme/tokens';
import type { Post } from '@/types';

function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function PostMarker({ post, onSelect }: { post: Post; onSelect: (post: Post) => void }) {
  // Alteramos a key para forçar o remount em ambiente de desenvolvimento durante Fast Refresh
  const [tracks, setTracks] = useState(true);

  if (!post.location) return null;

  const color = postStatusColor[post.status];
  const emoji = speciesDisplay[post.species].emoji;
  const approximate = post.status === PostStatus.LOST || post.status === PostStatus.FOUND;

  // Path do "teardrop" simulando o border-radius: 50% 50% 50% 4px do mockup.
  // Fica perfeitamente centralizado em x=40 e com a ponta apontando para baixo em y=68.
  const pinPath = "M 40 68 C 40 68 22 45 22 30 C 22 18 28 12 40 12 C 52 12 58 18 58 30 C 58 45 40 68 40 68 Z";

  return (
    <Marker
      coordinate={{ latitude: post.location.latitude, longitude: post.location.longitude }}
      anchor={{ x: 0.5, y: 0.85 }}
      tracksViewChanges={tracks}
      onPress={() => onSelect(post)}
    >
      <View 
        onLayout={() => setTimeout(() => setTracks(false), Platform.OS === 'android' ? 1000 : 500)}
        style={{ width: 80, height: 80, alignItems: 'center', justifyContent: 'center' }}
      >
        <Svg width={80} height={80} style={{ position: 'absolute' }}>
          {approximate && (
            <Circle cx={40} cy={30} r={39} fill={withAlpha(color, 0.16)} />
          )}
          <Path d={pinPath} fill={color} stroke="#ffffff" strokeWidth="2.5" strokeLinejoin="round" />
        </Svg>
        
        {/* Usamos Text nativo ao invés de SvgText para evitar bugs do Android com emojis dentro de SVGs */}
        <View style={{ position: 'absolute', top: 18, width: 80, alignItems: 'center' }}>
          <Text style={{ fontSize: 18, textAlign: 'center' }}>{emoji}</Text>
        </View>
      </View>
    </Marker>
  );
}
