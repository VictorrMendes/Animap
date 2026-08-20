import { create } from 'zustand';

import type { User } from '@/types';

/**
 * Estado global de autenticação (architecture.md §12). Guarda o usuário autenticado e o
 * flag de inicialização (enquanto o listener do Firebase resolve a sessão persistida).
 */
interface AuthState {
  user: User | null;
  /** true até o primeiro resultado do onAuthStateChanged. */
  initializing: boolean;
  setUser: (user: User | null) => void;
  setInitializing: (initializing: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  initializing: true,
  setUser: (user) => set({ user }),
  setInitializing: (initializing) => set({ initializing }),
}));
