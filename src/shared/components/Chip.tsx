import { Pressable, Text } from 'react-native';

import { colors } from '@/theme/tokens';

import { Icon } from './Icon';

export interface ChipProps {
  label: string;
  active?: boolean;
  icon?: string;
  onPress?: () => void;
}

export function Chip({ label, active = false, icon, onPress }: ChipProps) {
  const iconColor = active ? colors.textInverse : colors.textPrimary;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'none'}
      className={[
        'h-[32px] flex-row items-center gap-[6px] rounded-chip px-3',
        active ? 'bg-primary' : 'bg-surface border border-divider',
      ].join(' ')}
    >
      {icon ? <Icon name={icon} size={18} color={iconColor} /> : null}
      <Text
        className={[
          'font-medium text-[14px]',
          active ? 'text-text-inverse' : 'text-text-primary',
        ].join(' ')}
      >
        {label}
      </Text>
    </Pressable>
  );
}
