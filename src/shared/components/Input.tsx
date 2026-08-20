import { useState } from 'react';
import { Pressable, Text, TextInput, type TextInputProps, View } from 'react-native';

import { colors } from '@/theme/tokens';

import { Icon } from './Icon';

export interface InputProps extends Omit<TextInputProps, 'className'> {
  label?: string;
  /** Ícone Material Symbols à esquerda (ex.: "mail", "lock"). */
  icon?: string;
  error?: string;
  /** Ativa alternância de visibilidade (campo de senha). */
  secure?: boolean;
}

// Inputs conforme design-system §11 / animap.css (.input): altura 52, radius 14, foco em primary.
export function Input({ label, icon, error, secure = false, ...rest }: InputProps) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(secure);

  const borderClass = error ? 'border-error' : focused ? 'border-primary' : 'border-border';

  return (
    <View className="gap-[6px]">
      {label ? <Text className="font-semibold text-[13px] text-text-primary">{label}</Text> : null}

      <View
        className={`min-h-[52px] flex-row items-center gap-2 rounded-input border-[1.5px] bg-surface px-[14px] ${borderClass}`}
      >
        {icon ? <Icon name={icon} size={20} color={colors.textDisabled} /> : null}

        <TextInput
          className="flex-1 font-sans text-[15px] text-text-primary"
          placeholderTextColor={colors.textDisabled}
          secureTextEntry={hidden}
          autoCapitalize="none"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...rest}
        />

        {secure ? (
          <Pressable onPress={() => setHidden((v) => !v)} accessibilityRole="button" hitSlop={8}>
            <Icon name={hidden ? 'visibility_off' : 'visibility'} size={20} color={colors.textDisabled} />
          </Pressable>
        ) : null}
      </View>

      {error ? <Text className="text-[12px] text-error">{error}</Text> : null}
    </View>
  );
}
