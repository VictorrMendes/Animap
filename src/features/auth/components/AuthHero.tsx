import { LinearGradient } from 'expo-linear-gradient';
import { Text, View } from 'react-native';

import { Icon } from '@/shared/components/Icon';
import { colors } from '@/theme/tokens';

// Hero do auth.html: gradiente 160deg dark→primary→light, cantos inferiores arredondados (r-sheet).
export function AuthHero({ subtitle }: { subtitle: string }) {
  return (
    <LinearGradient
      colors={[colors.primaryDark, colors.primary, colors.primaryLight]}
      locations={[0, 0.55, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0.4, y: 1 }}
      style={{ borderBottomLeftRadius: 28, borderBottomRightRadius: 28 }}
    >
      <View className="px-4 pb-6 pt-8">
        <View className="flex-row items-center gap-2">
          <Icon name="pets" size={40} color={colors.textInverse} />
          <Text className="font-extrabold text-[34px] text-text-inverse">AniMap</Text>
        </View>
        <Text className="mt-3 max-w-[280px] text-[16px] text-text-inverse/90">{subtitle}</Text>
      </View>
    </LinearGradient>
  );
}
