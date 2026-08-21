import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { MatchSuggestionStatus } from '@/constants/enums';
import { EmptyState } from '@/shared/components/EmptyState';
import { Icon } from '@/shared/components/Icon';
import { useAuthStore } from '@/shared/stores/AuthStore';
import { colors } from '@/theme/tokens';

import { MatchSuggestionCard } from '../components/MatchSuggestionCard';
import { useMatchSuggestion, useResolveMatch } from '../hooks/useMatchSuggestion';

export function MatchSuggestionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const uid = useAuthStore((s) => s.user?.id);
  const { data, isLoading } = useMatchSuggestion(id);
  const resolve = useResolveMatch(id);

  const handleResolve = (decision: MatchSuggestionStatus) => resolve.mutate(decision);

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      <View className="h-[56px] flex-row items-center gap-2 border-b border-divider bg-surface px-3">
        <Pressable onPress={() => router.back()} hitSlop={8} accessibilityRole="button">
          <Icon name="arrow_back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text className="font-bold text-[18px] text-text-primary">Sugestão de match</Text>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : !data ? (
        <EmptyState
          icon="link_off"
          title="Sugestão indisponível"
          message="Esta sugestão de match não existe mais ou você não tem acesso a ela."
        />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <MatchSuggestionCard
            view={data}
            isCaseOwner={uid === data.match.caseOwnerId}
            onResolve={handleResolve}
            resolving={resolve.isPending}
          />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
