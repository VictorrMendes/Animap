import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';

import { usernameSchema } from '@/features/auth/schemas';

import { useAuth } from '@/features/auth/hooks/useAuth';
import { Button } from '@/shared/components/Button';
import { Input } from '@/shared/components/Input';
import { UserAvatar } from '@/shared/components/UserAvatar';
import { UserService } from '../services/UserService';
import { colors } from '@/theme/tokens';
import { useQueryClient } from '@tanstack/react-query';

const editProfileSchema = z.object({
  displayName: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  username: usernameSchema,
  bio: z.string().max(160, 'Bio muito longa').optional(),
});

type EditProfileForm = z.infer<typeof editProfileSchema>;

export function EditProfileScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { control, handleSubmit, formState: { errors } } = useForm<EditProfileForm>({
    resolver: zodResolver(editProfileSchema),
    defaultValues: {
      displayName: user?.displayName || '',
      username: user?.username || '',
      bio: user?.bio || '',
    },
  });

  if (!user) return null;

  async function onSubmit(data: EditProfileForm) {
    try {
      setLoading(true);
      
      // Update basic profile
      if (data.displayName !== user?.displayName || data.bio !== user?.bio) {
        await UserService.updateProfile({
          displayName: data.displayName,
          bio: data.bio,
        });
      }

      // Update username separately (uses transaction on usernames col)
      if (data.username !== user?.username) {
        await UserService.changeUsername(user?.username || null, data.username);
      }

      queryClient.invalidateQueries({ queryKey: ['user', user?.id] });
      router.back();
    } catch (e) {
      Alert.alert('Erro ao salvar', e instanceof Error ? e.message : 'Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  function confirmDelete() {
    Alert.alert(
      'Excluir Conta',
      'Tem certeza que deseja excluir sua conta permanentemente? Esta ação apagará todos os seus posts e não poderá ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Excluir', 
          style: 'destructive', 
          onPress: async () => {
            try {
              setDeleting(true);
              await UserService.deleteAccount();
              // deleteAccount encerra a sessão (deleteUser/signOut) → o listener leva ao login.
            } catch (e) {
              Alert.alert('Erro', e instanceof Error ? e.message : 'Não foi possível excluir.');
              setDeleting(false);
            }
          } 
        }
      ]
    );
  }

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      <View className="flex-row items-center justify-between border-b border-divider px-4 py-3 bg-surface">
        <Text className="font-bold text-[18px] text-text-primary">Editar Perfil</Text>
        <View className="w-24">
          <Button 
            title="Cancelar" 
            variant="ghost" 
            onPress={() => router.back()} 
            disabled={loading || deleting} 
          />
        </View>
      </View>

      <ScrollView className="flex-1 p-4">
        <View className="items-center mb-6">
          <UserAvatar uri={user.avatarUrl} size={100} verified={user.isVerified} />
          <View className="mt-2 w-32"><Button title="Alterar Foto" variant="ghost" /></View>
        </View>

        <Controller
          control={control}
          name="displayName"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Nome"
              placeholder="Seu nome"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.displayName?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="username"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Username"
              placeholder="seu_usuario"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.username?.message}
              autoCapitalize="none"
            />
          )}
        />

        <Controller
          control={control}
          name="bio"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Bio"
              placeholder="Fale um pouco sobre você..."
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.bio?.message}
              multiline
              numberOfLines={3}
            />
          )}
        />

        <View className="mt-4">
          <Button
            title={loading ? "Salvando..." : "Salvar Alterações"}
            onPress={handleSubmit(onSubmit)}
            disabled={loading || deleting}
          />
        </View>

        <View className="mt-12 border-t border-divider pt-6">
          <Text className="text-[14px] text-error font-semibold mb-2">Zona de Perigo</Text>
          <Text className="text-[12px] text-text-secondary mb-4">
            A exclusão da sua conta apaga seus posts, dados pessoais e reserva de username (LGPD). Comentários e curtidas podem permanecer anonimizados.
          </Text>
          <View className="border-error border-2 rounded-btn overflow-hidden">
            <Button
              title={deleting ? "Excluindo..." : "Excluir Conta Permanentemente"}
              variant="secondary"
              icon="delete_forever"
              onPress={confirmDelete}
              disabled={loading || deleting}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
