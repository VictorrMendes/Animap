import { Redirect, Stack } from 'expo-router';

import { useAuthStore } from '@/shared/stores/AuthStore';

export default function AuthLayout() {
  const user = useAuthStore((s) => s.user);
  const initializing = useAuthStore((s) => s.initializing);

  if (initializing) return null;
  // Já autenticado: não faz sentido ver login/cadastro.
  if (user) return <Redirect href="/" />;

  return <Stack screenOptions={{ headerShown: false }} />;
}
