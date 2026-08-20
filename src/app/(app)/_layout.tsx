import { Redirect, Stack } from 'expo-router';

import { useAuthStore } from '@/shared/stores/AuthStore';

// Guarda de sessão + Stack: as tabs vivem em (tabs); o detalhe do Post é empilhado por cima.
export default function AppLayout() {
  const user = useAuthStore((s) => s.user);
  const initializing = useAuthStore((s) => s.initializing);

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
