import { FlashList } from '@shopify/flash-list';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/shared/components/EmptyState';
import { Icon } from '@/shared/components/Icon';
import { speciesDisplay } from '@/shared/constants/postDisplay';
import { relativeTime } from '@/shared/utils/time';
import { colors } from '@/theme/tokens';

import { animalEventDisplay, animalStatusDisplay } from '../constants';
import { useAnimal, useAnimalTimeline } from '../hooks/useAnimal';
import type { AnimalEvent } from '../services/AnimalTimelineService';
import type { Animal } from '../types';

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View className="items-center">
      <Text className="text-[16px] font-extrabold text-text-primary">{value}</Text>
      <Text className="text-[12px] text-text-secondary">{label}</Text>
    </View>
  );
}

function Hero({ animal }: { animal: Animal }) {
  const status = animalStatusDisplay[animal.status];
  const emoji = speciesDisplay[animal.species].emoji;
  return (
    <View className="items-center gap-2 bg-surface p-4">
      <View className="h-24 w-24 items-center justify-center rounded-full bg-divider">
        <Text className="text-[44px]">{emoji}</Text>
      </View>
      <View
        style={{ backgroundColor: status.color }}
        className="h-[26px] flex-row items-center rounded-chip px-[10px]"
      >
        <Text className="text-[12px] font-bold text-text-inverse">{status.label}</Text>
      </View>

      <Text className="mt-1 text-[12px] text-text-secondary">Apelidos conhecidos</Text>
      <View className="flex-row flex-wrap justify-center gap-2">
        {animal.knownNicknames.map((n) => (
          <View key={n} className="rounded-chip bg-divider px-3 py-1">
            <Text className="text-[13px] font-semibold text-text-primary">{`"${n}"`}</Text>
          </View>
        ))}
      </View>

      <View className="mt-2 flex-row gap-6">
        <Stat value={String(animal.linkedPosts.length)} label="Posts" />
        <Stat value={emoji} label="Espécie" />
      </View>

      <View className="mt-3 w-full flex-row items-center justify-between">
        <Text className="text-[16px] font-bold text-text-primary">Linha do tempo</Text>
        <Text className="text-[12px] text-text-secondary">events (ADR-004)</Text>
      </View>
    </View>
  );
}

function EventRow({ event }: { event: AnimalEvent }) {
  const d = animalEventDisplay[event.type];
  return (
    <View className="flex-row gap-3 px-4 py-2">
      <View
        style={{ backgroundColor: d.color }}
        className="h-9 w-9 items-center justify-center rounded-full"
      >
        <Icon name={d.icon} size={20} color={colors.textInverse} />
      </View>
      <View className="flex-1 rounded-[16px] bg-surface p-3">
        <Text className="text-[14px] font-semibold text-text-primary">{event.description}</Text>
        {event.occurredAt ? (
          <Text className="mt-[2px] text-[12px] text-text-secondary">
            {relativeTime(event.occurredAt.toDate())}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export function AnimalScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const animalQ = useAnimal(id);
  const timelineQ = useAnimalTimeline(id);

  const events = timelineQ.data?.pages.flatMap((p) => p.events) ?? [];

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      <View className="h-[56px] flex-row items-center gap-2 border-b border-divider bg-surface px-3">
        <Pressable onPress={() => router.back()} hitSlop={8} accessibilityRole="button">
          <Icon name="arrow_back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text className="font-bold text-[18px] text-text-primary">Animal</Text>
      </View>

      {animalQ.isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : !animalQ.data ? (
        <EmptyState icon="pets" title="Animal não encontrado" message="Este animal consolidado não existe." />
      ) : (
        <FlashList
          data={events}
          keyExtractor={(e) => e.id}
          ListHeaderComponent={<Hero animal={animalQ.data} />}
          renderItem={({ item }) => <EventRow event={item} />}
          ListEmptyComponent={
            timelineQ.isLoading ? null : (
              <View className="p-6">
                <Text className="text-center text-[13px] text-text-secondary">Sem eventos ainda.</Text>
              </View>
            )
          }
          onEndReached={() => {
            if (timelineQ.hasNextPage && !timelineQ.isFetchingNextPage) timelineQ.fetchNextPage();
          }}
          onEndReachedThreshold={0.6}
        />
      )}
    </SafeAreaView>
  );
}
