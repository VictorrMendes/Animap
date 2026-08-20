import { Text, View } from 'react-native';

import type { PostStatus } from '@/constants/enums';
import { statusDisplay } from '@/shared/constants/postDisplay';
import { colors } from '@/theme/tokens';

import { Icon } from './Icon';

// Único elemento que usa a cor semântica do status (design-system §15/§22). animap.css .badge.
export function StatusBadge({ status }: { status: PostStatus }) {
  const d = statusDisplay[status];
  return (
    <View
      style={{ backgroundColor: d.color }}
      className="h-[26px] flex-row items-center gap-[5px] rounded-chip px-[10px]"
    >
      <Icon name={d.icon} size={15} color={colors.textInverse} />
      <Text className="font-bold text-[12px] text-text-inverse">{d.label}</Text>
    </View>
  );
}
