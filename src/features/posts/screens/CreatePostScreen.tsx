import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PostStatus, Species } from '@/constants/enums';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { LocationPickerModal } from '@/features/map/components/LocationPickerModal';
import { Button } from '@/shared/components/Button';
import { Icon } from '@/shared/components/Icon';
import { Input } from '@/shared/components/Input';
import type { GeoLocation } from '@/shared/utils/geo';
import { colors } from '@/theme/tokens';

import { PhotoPicker } from '../components/PhotoPicker';
import { SpeciesSelector } from '../components/SpeciesSelector';
import { StatusSelector } from '../components/StatusSelector';
import { useCreatePost } from '../hooks/useCreatePost';
import { createPostFormSchema, type CreatePostForm } from '../schemas';

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <View className="gap-[6px]">
      <Text className="font-semibold text-[13px] text-text-primary">
        {label} {hint ? <Text className="text-[12px] text-text-secondary">{hint}</Text> : null}
      </Text>
      {children}
    </View>
  );
}

function ToggleRow({ label, value, onValueChange }: { label: string; value: boolean; onValueChange: (v: boolean) => void }) {
  return (
    <View className="flex-row items-center justify-between py-1">
      <Text className="text-[14px] text-text-primary">{label}</Text>
      <Switch value={value} onValueChange={onValueChange} trackColor={{ true: colors.primaryLight }} thumbColor={value ? colors.primary : undefined} />
    </View>
  );
}

export function CreatePostScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const createPost = useCreatePost();

  const [status, setStatus] = useState<PostStatus>(PostStatus.STREET);
  const [species, setSpecies] = useState<Species>(Species.DOG);
  const [photos, setPhotos] = useState<string[]>([]);
  const [location, setLocation] = useState<GeoLocation | null>(null);
  const [contactPhone, setContactPhone] = useState('');
  const [adoption, setAdoption] = useState({ neutered: false, vaccinated: false, dewormed: false });
  const [formError, setFormError] = useState<string | null>(null);
  const [pickerVisible, setPickerVisible] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CreatePostForm>({
    resolver: zodResolver(createPostFormSchema),
    defaultValues: { nickname: '', caption: '' },
  });

  const isSensitive = status === PostStatus.LOST || status === PostStatus.FOUND;

  async function onPublish(values: CreatePostForm) {
    setFormError(null);
    if (photos.length === 0) {
      setFormError('Adicione ao menos 1 foto.');
      return;
    }
    if (!user) return;
    try {
      await createPost.mutateAsync({
        status,
        species,
        nickname: values.nickname,
        caption: values.caption,
        photoUris: photos,
        location,
        lost: isSensitive ? { contactPhone: contactPhone.trim() || undefined } : undefined,
        adoption: status === PostStatus.ADOPTION ? adoption : undefined,
      });
      router.replace('/');
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Falha ao publicar.');
    }
  }

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-surface">
      <View className="h-[56px] flex-row items-center gap-2 border-b border-divider px-3">
        <Pressable onPress={() => router.replace('/')} hitSlop={8}>
          <Icon name="close" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text className="font-bold text-[18px] text-text-primary">Novo Post</Text>
      </View>

      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 24 }}>
          <Field label="Fotos" hint="(a 1ª é a capa)">
            <PhotoPicker uris={photos} onChange={setPhotos} />
          </Field>

          <Field label="Status da publicação">
            <StatusSelector value={status} onChange={setStatus} />
          </Field>

          <Field label="Espécie">
            <SpeciesSelector value={species} onChange={setSpecies} />
          </Field>

          <Controller
            control={control}
            name="nickname"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Apelido" icon="sell" placeholder="Ex.: Rex" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.nickname?.message} autoCapitalize="sentences" />
            )}
          />

          <Controller
            control={control}
            name="caption"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Legenda" placeholder="Conte a história desta publicação..." value={value} onChangeText={onChange} onBlur={onBlur} error={errors.caption?.message} multiline autoCapitalize="sentences" />
            )}
          />

          <Field label="Localização" hint="(pode ser diferente de onde você está)">
            <Button
              title={location ? 'Localização definida ✓' : 'Escolher no mapa'}
              icon={location ? 'check_circle' : 'map'}
              variant="secondary"
              onPress={() => setPickerVisible(true)}
            />
          </Field>

          {isSensitive ? (
            <View className="flex-row gap-[10px] rounded-input border border-[#FFE4A3] bg-[#FFF8E6] p-3">
              <Icon name="shield" size={20} color={colors.amber} />
              <Text className="flex-1 text-[13px] text-[#8A6100]">
                Por ser um Post {status === PostStatus.LOST ? 'Perdido' : 'Encontrado'}, a localização
                exata será ofuscada em 100–300&nbsp;m antes de salvar (ADR-009).
              </Text>
            </View>
          ) : null}

          {isSensitive ? (
            <Input
              label="Telefone / WhatsApp"
              icon="call"
              placeholder="(11) 9 9999-0000"
              keyboardType="phone-pad"
              value={contactPhone}
              onChangeText={setContactPhone}
            />
          ) : null}

          {status === PostStatus.ADOPTION ? (
            <Field label="Detalhes de adoção">
              <ToggleRow label="Castrado" value={adoption.neutered} onValueChange={(v) => setAdoption((a) => ({ ...a, neutered: v }))} />
              <ToggleRow label="Vacinado" value={adoption.vaccinated} onValueChange={(v) => setAdoption((a) => ({ ...a, vaccinated: v }))} />
              <ToggleRow label="Vermifugado" value={adoption.dewormed} onValueChange={(v) => setAdoption((a) => ({ ...a, dewormed: v }))} />
            </Field>
          ) : null}

          {formError ? <Text className="text-[12px] text-error">{formError}</Text> : null}

          <Button
            title={createPost.isPending ? 'Publicando...' : 'Publicar'}
            icon="campaign"
            loading={createPost.isPending}
            onPress={handleSubmit(onPublish)}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      <LocationPickerModal
        visible={pickerVisible}
        initial={location}
        onConfirm={(loc) => {
          setLocation(loc);
          setPickerVisible(false);
        }}
        onClose={() => setPickerVisible(false)}
      />
    </SafeAreaView>
  );
}
