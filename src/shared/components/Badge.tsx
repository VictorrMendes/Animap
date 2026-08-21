import { Text, View } from 'react-native';

import { colors } from '@/theme/tokens';

import { Icon } from './Icon';

export interface BadgeProps {
  label: string;
  color: string;
  icon?: string;
}

export function Badge({ label, color, icon }: BadgeProps) {
  return (
    <View
      style={{ backgroundColor: color }}
      className="h-[26px] flex-row items-center gap-[5px] rounded-chip px-[10px]"
    >
      {icon ? <Icon name={icon} size={15} color={colors.textInverse} /> : null}
      <Text className="font-bold text-[12px] text-text-inverse">{label}</Text>
    </View>
  );
}
