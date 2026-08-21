import '../global.css';

import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
} from '@expo-google-fonts/inter';
import NetInfo from '@react-native-community/netinfo';
import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAuthSession } from '@/features/auth/hooks/useAuth';
import { colors } from '@/theme/tokens';

// Conectividade → TanStack pausa mutations quando offline e as retoma ao reconectar (offline de
// escrita, architecture §16). Como as transactions do Firestore não rodam offline, a mutation
// inteira fica pausada (com o update otimista já visível) e é reexecutada quando a rede volta.
//
// NOTA: a persistência do CACHE (offline de leitura, LOCAL-60) foi removida temporariamente —
// o persister em JSON quebra os Timestamp do Firestore (perdem `.toDate()` ao restaurar). Volta
// com serialização Timestamp-safe (ver LOCAL-60).
onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => setOnline(state.isConnected ?? false)),
);

export default function RootLayout() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 1000 * 60 * 5,
            retry: 2,
          },
        },
      }),
  );

  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
    MaterialSymbolsRounded: require('../../assets/fonts/MaterialSymbolsRounded.ttf'),
  });

  // Assina a sessão persistida do Firebase (reflete no AuthStore).
  useAuthSession();

  if (!fontsLoaded) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <Stack screenOptions={{ headerShown: false }} />
        </SafeAreaProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
