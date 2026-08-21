import { Alert, Linking, Pressable, Text, View, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useColorScheme } from 'nativewind';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { UserService } from '@/features/profile/services/UserService';
import { Icon } from '@/shared/components/Icon';
import { colors } from '@/theme/tokens';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';

export function SettingsScreen() {
  const router = useRouter();
  const { colorScheme, setColorScheme } = useColorScheme();
  const { signOut } = useAuth();

  function confirmDelete() {
    Alert.alert(
      'Excluir Conta',
      'Tem certeza que deseja excluir sua conta permanentemente?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Excluir', 
          style: 'destructive', 
          onPress: async () => {
            try {
              await UserService.deleteAccount();
            } catch (e) {
              Alert.alert('Erro', e instanceof Error ? e.message : 'Falha ao excluir.');
            }
          } 
        }
      ]
    );
  }

  const themes = [
    { label: 'Claro', value: 'light' },
    { label: 'Escuro', value: 'dark' },
    { label: 'Sistema', value: 'system' }
  ] as const;

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      <View className="flex-row items-center justify-between border-b border-divider px-4 py-3 bg-surface">
        <Pressable onPress={() => router.back()} className="w-10">
          <Icon name="arrow_back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text className="font-bold text-[18px] text-text-primary">Configurações</Text>
        <View className="w-10" />
      </View>

      <ScrollView className="flex-1 px-4 py-4">
        <View className="mb-6">
          <Text className="mb-2 text-[14px] font-bold text-text-secondary">TEMA</Text>
          <View className="overflow-hidden rounded-2xl bg-surface border border-divider">
            {themes.map((t, i) => (
              <Pressable
                key={t.value}
                className={`flex-row items-center justify-between p-4 ${i > 0 ? 'border-t border-divider' : ''}`}
                onPress={() => setColorScheme(t.value)}
              >
                <Text className="text-[16px] text-text-primary">{t.label}</Text>
                {colorScheme === t.value && <Icon name="check" size={20} color={colors.primary} />}
              </Pressable>
            ))}
          </View>
        </View>

        <View className="mb-6">
          <Text className="mb-2 text-[14px] font-bold text-text-secondary">SOBRE</Text>
          <View className="overflow-hidden rounded-2xl bg-surface border border-divider">
            <View className="flex-row items-center justify-between p-4 border-b border-divider">
              <Text className="text-[16px] text-text-primary">Versão</Text>
              <Text className="text-[16px] text-text-secondary">{Constants.expoConfig?.version ?? '1.0.0'}</Text>
            </View>
            <Pressable
              className="flex-row items-center justify-between p-4"
              onPress={() => Linking.openURL('https://animap.app/terms')}
            >
              <Text className="text-[16px] text-text-primary">Termos e Privacidade (LGPD)</Text>
              <Icon name="open_in_new" size={20} color={colors.textSecondary} />
            </Pressable>
          </View>
        </View>

        <View className="mb-6">
          <Text className="mb-2 text-[14px] font-bold text-error">CONTA</Text>
          <View className="overflow-hidden rounded-2xl bg-surface border border-divider">
            <Pressable
              className="flex-row items-center p-4 border-b border-divider"
              onPress={signOut}
            >
              <Icon name="logout" size={20} color={colors.textPrimary} />
              <Text className="ml-3 text-[16px] text-text-primary">Sair da conta</Text>
            </Pressable>
            <Pressable
              className="flex-row items-center p-4"
              onPress={confirmDelete}
            >
              <Icon name="delete_forever" size={20} color={colors.error} />
              <Text className="ml-3 text-[16px] text-error">Excluir conta</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
