import { FlashList } from '@shopify/flash-list';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { View, Text, ActivityIndicator, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnimalEventType } from '@/constants/enums';
import { Card } from '@/shared/components/Card';
import { Icon } from '@/shared/components/Icon';
import { EmptyState } from '@/shared/components/EmptyState';
import { relativeTime } from '@/shared/utils/time';
import { colors } from '@/theme/tokens';

import { useAnimal, useAnimalTimeline } from '../hooks/useAnimalTimeline';
import type { AnimalEvent } from '../services/AnimalTimelineService';

export function AnimalTimelineScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const animalQuery = useAnimal(id);
  const eventsQuery = useAnimalTimeline(id);

  const events = eventsQuery.data?.pages.flatMap((p) => p.events) ?? [];

  if (animalQuery.isLoading) {
    return (
      <SafeAreaView edges={['top']} className="flex-1 bg-surface items-center justify-center">
        <ActivityIndicator color={colors.primary} />
      </SafeAreaView>
    );
  }

  if (animalQuery.isError || !animalQuery.data) {
    return (
      <SafeAreaView edges={['top']} className="flex-1 bg-surface">
        <View className="h-[56px] flex-row items-center border-b border-divider px-3">
          <Pressable onPress={() => router.back()} hitSlop={8}>
            <Icon name="arrow_back" size={24} color={colors.textPrimary} />
          </Pressable>
        </View>
        <EmptyState icon="error" title="Erro" message="Não foi possível carregar o animal." />
      </SafeAreaView>
    );
  }

  const animal = animalQuery.data;

  function renderHeader() {
    return (
      <View className="mb-6 px-4">
        <View className="mb-4 mt-2 items-center justify-center">
          <View className="h-24 w-24 rounded-full bg-divider items-center justify-center overflow-hidden">
             <Icon name="pets" size={40} color={colors.textSecondary} />
          </View>
        </View>
        <Text className="text-center font-bold text-[24px] text-text-primary">
          {animal.knownNicknames.join(' • ') || 'Sem apelido conhecido'}
        </Text>
        <Text className="mt-1 text-center font-semibold text-[14px] text-primary">
          {animal.species === 'DOG' ? 'Cachorro' : animal.species === 'CAT' ? 'Gato' : 'Outro'} • Status: {animal.status}
        </Text>
        <Text className="mt-2 text-center text-[13px] text-text-secondary">
          {animal.linkedPosts.length} postagens vinculadas
        </Text>
      </View>
    );
  }

  function renderEvent({ item }: { item: AnimalEvent }) {
    return (
      <View className="px-4 py-2">
        <Card>
          <View className="flex-row items-start gap-3">
            <View className="mt-1 h-8 w-8 items-center justify-center rounded-full bg-primary/10">
              <Icon 
                name={item.type === AnimalEventType.POST ? 'post_add' : 'update'} 
                size={16} 
                color={colors.primary} 
              />
            </View>
            <View className="flex-1">
              <View className="flex-row items-center justify-between">
                <Text className="font-bold text-[14px] text-text-primary">{item.type}</Text>
                <Text className="text-[12px] text-text-secondary">{relativeTime(item.occurredAt.toDate())}</Text>
              </View>
              <Text className="mt-1 text-[14px] text-text-secondary">{item.description}</Text>
              {item.postId && (
                <Pressable className="mt-2" onPress={() => router.push({ pathname: '/(app)/post/[id]', params: { id: item.postId! } })}>
                  <Text className="font-semibold text-[13px] text-primary">Ver Postagem Relacionada</Text>
                </Pressable>
              )}
            </View>
          </View>
        </Card>
      </View>
    );
  }

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-surface">
      <View className="h-[56px] flex-row items-center gap-2 border-b border-divider px-3">
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Icon name="arrow_back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text className="font-bold text-[18px] text-text-primary">Linha do Tempo</Text>
      </View>

      <FlashList
        data={events}
        keyExtractor={(item) => item.id}
        renderItem={renderEvent}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          eventsQuery.isLoading ? (
             <ActivityIndicator className="mt-8" color={colors.primary} />
          ) : (
             <EmptyState icon="history" title="Nenhum evento" message="Este animal não tem eventos registrados." />
          )
        }
        onEndReached={() => {
          if (eventsQuery.hasNextPage && !eventsQuery.isFetchingNextPage) eventsQuery.fetchNextPage();
        }}
        onEndReachedThreshold={0.6}
        contentContainerStyle={{ paddingBottom: 24 }}
      />
    </SafeAreaView>
  );
}
