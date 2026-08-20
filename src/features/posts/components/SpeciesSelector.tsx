import { Pressable, ScrollView, Text } from 'react-native';

import { Species } from '@/constants/enums';
import { speciesDisplay } from '@/shared/constants/postDisplay';

// Seletor de espécie em chips horizontais (create-post.html). Cobre todos os valores de Species.
export function SpeciesSelector({
  value,
  onChange,
}: {
  value: Species;
  onChange: (species: Species) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8 }}
    >
      {Object.values(Species).map((species) => {
        const selected = value === species;
        const d = speciesDisplay[species];
        return (
          <Pressable
            key={species}
            onPress={() => onChange(species)}
            className={`h-[32px] flex-row items-center gap-[6px] rounded-chip border px-[14px] ${
              selected ? 'border-primary bg-primary' : 'border-border bg-surface'
            }`}
          >
            <Text className="text-[14px]">{d.emoji}</Text>
            <Text
              className={`font-semibold text-[13px] ${
                selected ? 'text-text-inverse' : 'text-text-primary'
              }`}
            >
              {d.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
