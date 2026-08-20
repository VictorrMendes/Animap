import { Text, View } from 'react-native';

import type { Species } from '@/constants/enums';
import { speciesDisplay } from '@/shared/constants/postDisplay';

// Chip neutro (nunca cor de status — design-system §15). animap.css .chip.species.
export function SpeciesChip({ species }: { species: Species }) {
  const d = speciesDisplay[species];
  return (
    <View className="h-[32px] flex-row items-center gap-[6px] rounded-chip bg-divider px-[14px]">
      <Text className="text-[14px]">{d.emoji}</Text>
      <Text className="font-semibold text-[13px] text-text-primary">{d.label}</Text>
    </View>
  );
}
