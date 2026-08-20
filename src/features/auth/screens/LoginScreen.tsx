import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { Input } from '@/shared/components/Input';

import { AuthHero } from '../components/AuthHero';
import { useAuth } from '../hooks/useAuth';
import { loginSchema, type LoginInput } from '../schemas';

export function LoginScreen() {
  const { signIn } = useAuth();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  async function onSubmit(values: LoginInput) {
    setSubmitError(null);
    try {
      await signIn(values);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Falha ao entrar.');
    }
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-surface"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <AuthHero subtitle="A rede social que conecta pessoas e animais para resgates, reencontros e adoções." />

        <View className="gap-4 px-4 py-6">
          <Text className="font-bold text-[22px] text-text-primary">Bem-vindo de volta</Text>

          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="E-mail"
                icon="mail"
                placeholder="voce@email.com"
                keyboardType="email-address"
                autoComplete="email"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.email?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Senha"
                icon="lock"
                placeholder="••••••••"
                secure
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.password?.message}
              />
            )}
          />

          {submitError ? <Text className="text-[12px] text-error">{submitError}</Text> : null}

          <Button title="Entrar" onPress={handleSubmit(onSubmit)} loading={isSubmitting} />

          <View className="mt-2 flex-row justify-center gap-1">
            <Text className="text-[13px] text-text-secondary">Não tem conta?</Text>
            <Link href="/(auth)/signup" className="font-bold text-[13px] text-primary">
              Criar conta
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
