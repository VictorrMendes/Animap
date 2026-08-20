import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { Input } from '@/shared/components/Input';

import { AuthHero } from '../components/AuthHero';
import { useAuth } from '../hooks/useAuth';
import { signUpSchema, type SignUpInput } from '../schemas';

export function SignUpScreen() {
  const { signUp } = useAuth();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { displayName: '', username: '', email: '', password: '' },
  });

  async function onSubmit(values: SignUpInput) {
    setSubmitError(null);
    try {
      await signUp(values);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Falha ao criar conta.');
    }
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-surface"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <AuthHero subtitle="Crie sua conta e junte-se à comunidade de proteção animal." />

        <View className="gap-4 px-4 py-6">
          <Text className="font-bold text-[22px] text-text-primary">Criar conta</Text>

          <Controller
            control={control}
            name="displayName"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Nome"
                icon="person"
                placeholder="Seu nome"
                autoCapitalize="words"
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
                label="Nome de usuário"
                icon="alternate_email"
                placeholder="seu.usuario"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.username?.message}
              />
            )}
          />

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
                placeholder="mínimo 6 caracteres"
                secure
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.password?.message}
              />
            )}
          />

          {submitError ? <Text className="text-[12px] text-error">{submitError}</Text> : null}

          <Button title="Criar conta" onPress={handleSubmit(onSubmit)} loading={isSubmitting} />

          <View className="mt-2 flex-row justify-center gap-1">
            <Text className="text-[13px] text-text-secondary">Já tem conta?</Text>
            <Link href="/(auth)/login" className="font-bold text-[13px] text-primary">
              Entrar
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
