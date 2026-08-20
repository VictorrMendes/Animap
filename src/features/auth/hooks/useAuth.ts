import { useEffect } from 'react';

import { useAuthStore } from '@/shared/stores/AuthStore';

import type { LoginInput, SignUpInput } from '../schemas';
import { AuthService } from '../services/AuthService';

/**
 * Assina a sessão persistida do Firebase e reflete no AuthStore.
 * Deve ser chamado UMA vez, no root layout.
 */
export function useAuthSession(): void {
  const setUser = useAuthStore((s) => s.setUser);
  const setInitializing = useAuthStore((s) => s.setInitializing);

  useEffect(() => {
    const unsubscribe = AuthService.subscribeToSession((user) => {
      setUser(user);
      setInitializing(false);
    });
    return unsubscribe;
  }, [setUser, setInitializing]);
}

/** Ações e estado de autenticação para as telas. */
export function useAuth() {
  const user = useAuthStore((s) => s.user);
  const initializing = useAuthStore((s) => s.initializing);
  const setUser = useAuthStore((s) => s.setUser);

  async function signIn(input: LoginInput): Promise<void> {
    const signed = await AuthService.signIn(input);
    setUser(signed);
  }

  async function signUp(input: SignUpInput): Promise<void> {
    const created = await AuthService.signUp(input);
    setUser(created);
  }

  async function signOut(): Promise<void> {
    await AuthService.signOut();
    setUser(null);
  }

  return { user, initializing, isAuthenticated: user !== null, signIn, signUp, signOut };
}
