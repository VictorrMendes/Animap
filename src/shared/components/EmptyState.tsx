import { Text, View } from 'react-native';

import { colors } from '@/theme/tokens';

import { Icon } from './Icon';

// EmptyState conforme design-system §21 / animap.css (.empty).
export interface EmptyStateProps {
  icon: string;
  title: string;
  message?: string;
}

export function EmptyState({ icon, title, message }: EmptyStateProps) {
  return (
    <View className="flex-1 items-center justify-center gap-2 px-4 py-8">
      <Icon name={icon} size={56} color={colors.textDisabled} />
      <Text className="font-semibold text-[16px] text-text-primary">{title}</Text>
      {message ? (
        <Text className="text-center text-[13px] text-text-secondary">{message}</Text>
      ) : null}
    </View>
  );
}
