import { Pressable, Text, View } from 'react-native';

import { PostStatus } from '@/constants/enums';
import { statusDisplay } from '@/shared/constants/postDisplay';
import { colors } from '@/theme/tokens';

const OPTIONS: { status: PostStatus; label: string }[] = [
  { status: PostStatus.STREET, label: 'Animal de rua' },
  { status: PostStatus.LOST, label: 'Perdido' },
  { status: PostStatus.FOUND, label: 'Encontrado' },
  { status: PostStatus.ADOPTION, label: 'Adoção' },
];

// Seletor de status 2x2 (create-post.html .status-grid).
export function StatusSelector({
  value,
  onChange,
}: {
  value: PostStatus;
  onChange: (status: PostStatus) => void;
}) {
  return (
    <View className="flex-row flex-wrap gap-[10px]">
      {OPTIONS.map(({ status, label }) => {
        const selected = value === status;
        const color = statusDisplay[status].color;
        return (
          <Pressable
            key={status}
            onPress={() => onChange(status)}
            style={{ width: '47%', borderColor: selected ? color : colors.border }}
            className="flex-row items-center gap-[10px] rounded-btn border-[1.5px] bg-surface p-3"
          >
            <View style={{ width: 14, height: 14, borderRadius: 999, backgroundColor: color }} />
            <Text className="font-semibold text-[14px] text-text-primary">{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
