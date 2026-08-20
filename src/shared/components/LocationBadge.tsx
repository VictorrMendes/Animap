import { Text, View } from 'react-native';

import { colors } from '@/theme/tokens';

import { Icon } from './Icon';

// Chip discreto de localização (design-system §15). animap.css .location-badge.
export function LocationBadge({ label }: { label: string }) {
  return (
    <View className="flex-row items-center gap-[3px]">
      <Icon name="location_on" size={15} color={colors.textSecondary} />
      <Text className="text-[12px] text-text-secondary">{label}</Text>
    </View>
  );
}
