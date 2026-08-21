import { Image } from 'expo-image';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { MatchSuggestionStatus } from '@/constants/enums';
import { Icon } from '@/shared/components/Icon';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { colors } from '@/theme/tokens';

import type { MatchSuggestionView } from '../hooks/useMatchSuggestion';

const RESOLVED_LABEL: Partial<Record<MatchSuggestionStatus, string>> = {
  [MatchSuggestionStatus.CONFIRMED]: 'Vínculo confirmado — os posts agora são o mesmo animal.',
  [MatchSuggestionStatus.REJECTED]: 'Marcado como animais diferentes.',
  [MatchSuggestionStatus.SNOOZED]: 'Adiado — você pode decidir depois.',
};

function Photo({ uri }: { uri?: string }) {
  return (
    <View className="h-[150px] w-[132px] overflow-hidden rounded-[18px] bg-divider">
      {uri ? <Image source={uri} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : null}
    </View>
  );
}

export function MatchSuggestionCard({
  view,
  isCaseOwner,
  onResolve,
  resolving,
}: {
  view: MatchSuggestionView;
  isCaseOwner: boolean;
  onResolve: (decision: MatchSuggestionStatus) => void;
  resolving: boolean;
}) {
  const { match, postA, postB } = view;
  const pending = match.status === MatchSuggestionStatus.PENDING;

  return (
    <View className="rounded-sheet bg-surface p-5 shadow-md">
      <Text
        style={{ color: colors.error }}
        className="text-center text-[11px] font-bold uppercase tracking-wider"
      >
        Sugestão de vínculo
      </Text>
      <Text className="mt-3 text-center text-[20px] font-extrabold text-text-primary">É o mesmo animal?</Text>
      <Text className="mb-3 mt-1 text-center text-[13px] text-text-secondary">
        Alguém sugeriu que estas duas publicações são do mesmo animal.
      </Text>

      <View className="my-2 flex-row items-center justify-center gap-3">
        <View className="items-center gap-2">
          <Photo uri={postA?.photos[0]} />
          {postA ? <StatusBadge status={postA.status} /> : null}
        </View>
        <View
          style={{ backgroundColor: colors.primaryLight }}
          className="h-9 w-9 items-center justify-center rounded-full"
        >
          <Text className="text-[16px] font-extrabold text-text-inverse">?</Text>
        </View>
        <View className="items-center gap-2">
          <Photo uri={postB?.photos[0]} />
          {postB ? <StatusBadge status={postB.status} /> : null}
        </View>
      </View>

      {!pending ? (
        <View className="mt-4 flex-row items-center justify-center gap-2 rounded-input bg-background p-3">
          <Icon name="check_circle" size={18} color={colors.primary} />
          <Text className="text-[13px] text-text-secondary">{RESOLVED_LABEL[match.status] ?? 'Resolvido.'}</Text>
        </View>
      ) : isCaseOwner ? (
        <>
          <View className="mt-4 flex-row gap-[10px]">
            <ActionButton
              label="Sim"
              icon="check"
              variant="yes"
              disabled={resolving}
              onPress={() => onResolve(MatchSuggestionStatus.CONFIRMED)}
            />
            <ActionButton
              label="Não"
              icon="close"
              variant="no"
              disabled={resolving}
              onPress={() => onResolve(MatchSuggestionStatus.REJECTED)}
            />
            <ActionButton
              label="Não sei"
              icon="help"
              variant="maybe"
              disabled={resolving}
              onPress={() => onResolve(MatchSuggestionStatus.SNOOZED)}
            />
          </View>
          <Text className="mt-3 text-center text-[12px] text-text-secondary">
            Só você, como dono do caso, pode confirmar. O vínculo nunca é automático.
          </Text>
          {resolving ? <ActivityIndicator className="mt-2" color={colors.primary} /> : null}
        </>
      ) : (
        <View className="mt-4 flex-row items-center justify-center gap-2 rounded-input bg-background p-3">
          <Icon name="hourglass_empty" size={18} color={colors.textSecondary} />
          <Text className="text-[13px] text-text-secondary">Aguardando o dono do caso decidir.</Text>
        </View>
      )}
    </View>
  );
}

function ActionButton({
  label,
  icon,
  variant,
  disabled,
  onPress,
}: {
  label: string;
  icon: string;
  variant: 'yes' | 'no' | 'maybe';
  disabled: boolean;
  onPress: () => void;
}) {
  const container =
    variant === 'yes'
      ? 'bg-primary border-primary'
      : 'bg-surface border-border';
  const tint = variant === 'yes' ? colors.textInverse : variant === 'no' ? colors.error : colors.textSecondary;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      className={`h-[56px] flex-1 items-center justify-center gap-[2px] rounded-btn border-[1.5px] ${container} ${disabled ? 'opacity-60' : 'active:opacity-90'}`}
    >
      <Icon name={icon} size={22} color={tint} />
      <Text style={{ color: tint }} className="text-[13px] font-bold">
        {label}
      </Text>
    </Pressable>
  );
}
