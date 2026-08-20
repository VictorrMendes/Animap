import { Image } from 'expo-image';
import { View } from 'react-native';

import { colors } from '@/theme/tokens';

import { Icon } from './Icon';

// Avatar circular do usuário, com selo de verificação opcional (design-system §16). animap.css .avatar-verified.
export interface UserAvatarProps {
  uri?: string;
  size?: number;
  verified?: boolean;
}

export function UserAvatar({ uri, size = 40, verified = false }: UserAvatarProps) {
  const sealSize = Math.max(16, Math.round(size * 0.32));

  return (
    <View style={{ width: size, height: size }}>
      {uri ? (
        <Image
          source={uri}
          style={{ width: size, height: size, borderRadius: 999 }}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={150}
        />
      ) : (
        <View
          style={{ width: size, height: size, borderRadius: 999 }}
          className="items-center justify-center bg-divider"
        >
          <Icon name="person" size={size * 0.6} color={colors.textDisabled} />
        </View>
      )}

      {verified ? (
        <View
          style={{ width: sealSize, height: sealSize, borderRadius: 999, bottom: -2, right: -2 }}
          className="absolute items-center justify-center border-2 border-surface bg-info"
        >
          <Icon name="verified" size={sealSize * 0.7} color={colors.textInverse} />
        </View>
      ) : null}
    </View>
  );
}
