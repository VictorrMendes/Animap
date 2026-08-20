import { useLocalSearchParams } from 'expo-router';

import { ProfileScreen } from '@/features/profile/screens/ProfileScreen';

// Perfil de outro usuário (empilhado sobre as tabs).
export default function ProfileRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ProfileScreen userId={id} />;
}
