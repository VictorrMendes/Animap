import { Redirect, Stack } from 'expo-router';

import { useLostAlert } from '@/features/lost/hooks/useLostAlert';
import { useAuthStore } from '@/shared/stores/AuthStore';

// Guarda de sessão + Stack: as tabs vivem em (tabs); o detalhe do Post é empilhado por cima.
export default function AppLayout() {
  const user = useAuthStore((s) => s.user);
  const initializing = useAuthStore((s) => s.initializing);

  // Alerta comunitário de perdidos (ADR-021), derivado no cliente, só quando autenticado.
  // Chamado incondicionalmente (regra dos hooks); só age quando `enabled` é true.
  useLostAlert(!!user);

  if (initializing) return null;
  if (!user) return <Redirect href="/(auth)/login" />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="post/[id]" />
      <Stack.Screen name="user/[id]" />
      <Stack.Screen name="notifications" />
    </Stack>
  );
}
