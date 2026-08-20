import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { colors } from '@/theme/tokens';

import { Icon } from './Icon';

type ButtonVariant = 'primary' | 'secondary' | 'ghost';

export interface ButtonProps {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  /** Nome do ícone Material Symbols exibido antes do título. */
  icon?: string;
  fullWidth?: boolean;
}

// Botões conforme design-system §10 / animap.css (.btn): altura 52, radius 16.
const containerByVariant: Record<ButtonVariant, string> = {
  primary: 'bg-primary',
  secondary: 'bg-transparent border-[1.5px] border-primary',
  ghost: 'bg-divider',
};

const textByVariant: Record<ButtonVariant, string> = {
  primary: 'text-text-inverse',
  secondary: 'text-primary',
  ghost: 'text-text-primary',
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  fullWidth = true,
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const iconColor = variant === 'primary' ? colors.textInverse : colors.primary;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      className={[
        'h-[52px] flex-row items-center justify-center gap-2 rounded-btn px-3',
        containerByVariant[variant],
        fullWidth ? 'w-full' : 'self-start',
        isDisabled ? 'opacity-60' : 'active:opacity-90',
      ].join(' ')}
    >
      {loading ? (
        <ActivityIndicator color={iconColor} />
      ) : (
        <View className="flex-row items-center gap-2">
          {icon ? <Icon name={icon} size={20} color={iconColor} /> : null}
          <Text className={`font-semibold text-[16px] ${textByVariant[variant]}`}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}
