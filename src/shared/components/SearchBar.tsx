import { useState } from 'react';
import { Pressable, TextInput, type TextInputProps, View } from 'react-native';

import { colors } from '@/theme/tokens';

import { Icon } from './Icon';

export interface SearchBarProps extends Omit<TextInputProps, 'className'> {
  onClear?: () => void;
}

export function SearchBar({ value, onChangeText, onClear, ...rest }: SearchBarProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View
      className={`h-[44px] flex-row items-center gap-2 rounded-chip border bg-surface px-3 ${
        focused ? 'border-primary' : 'border-border'
      }`}
    >
      <Icon name="search" size={20} color={colors.textDisabled} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        className="flex-1 font-sans text-[15px] text-text-primary"
        placeholderTextColor={colors.textDisabled}
        autoCapitalize="none"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        returnKeyType="search"
        {...rest}
      />
      {value ? (
        <Pressable
          onPress={() => {
            onChangeText?.('');
            onClear?.();
          }}
          accessibilityRole="button"
          hitSlop={8}
        >
          <Icon name="close" size={18} color={colors.textDisabled} />
        </Pressable>
      ) : null}
    </View>
  );
}
