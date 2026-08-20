import { useAuth } from '@/features/auth/hooks/useAuth';
import { ProfileScreen } from '@/features/profile/screens/ProfileScreen';

// Aba Perfil = perfil do usuário atual.
export default function ProfileTab() {
  const { user } = useAuth();
  if (!user) return null;
  return <ProfileScreen userId={user.id} />;
}
