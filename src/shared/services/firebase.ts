/**
 * Ponto ÚNICO de inicialização do Firebase (Infrastructure Layer — architecture.md §7).
 * Nenhuma tela/componente/hook de UI importa o SDK do Firebase diretamente; sempre via Services.
 * Config vem de variáveis EXPO_PUBLIC_* (.env) — ver .env.example.
 */
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
// @ts-expect-error getReactNativePersistence existe apenas no bundle React Native do firebase/auth
// (resolvido pelo Metro em runtime); não está nos typings agregados usados pelo tsc.
import { getAuth, getReactNativePersistence, initializeAuth, type Auth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// initializeAuth com persistência em AsyncStorage; em Fast Refresh (já inicializado) cai para getAuth.
function resolveAuth(): Auth {
  try {
    return initializeAuth(app, {
      persistence: getReactNativePersistence(ReactNativeAsyncStorage),
    });
  } catch {
    return getAuth(app);
  }
}

export const auth = resolveAuth();
export const db = getFirestore(app);
// Upload de imagens é via Cloudinary (StorageService) — Firebase Storage não é usado.
