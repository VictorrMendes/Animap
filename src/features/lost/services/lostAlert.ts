/**
 * Alerta comunitário de Perdidos — DERIVADO NO CLIENTE (ADR-021, sem Cloud Functions).
 * Ao abrir o app: geoquery de Posts LOST recentes num raio de 5km da localização atual; para os
 * ainda não alertados, dispara uma notificação **local** (expo-notifications). `LOST_ALERT` nunca
 * é persistido no Firestore no MVP. O fan-out via push remoto fica para a Fase 2.
 *
 * IMPORTANTE: `expo-notifications` NÃO é suportado no Expo Go (push removido no SDK 53 — importar
 * o módulo já dispara o auto-registro de push e quebra o app). Por isso: (1) gate por Expo Go e
 * (2) import DINÂMICO — o módulo só é carregado num Development Build (ADR-012/025).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

import { PostStatus } from '@/constants/enums';
import { MapService } from '@/features/map/services/MapService';
import type { GeoLocation } from '@/shared/utils/geo';

const SEEN_KEY = 'lostAlert.seenIds';
const RADIUS_M = 5000;
const RECENT_DAYS = 7;
const MAX_SEEN = 200;

/** Expo Go não suporta expo-notifications; a notificação local só roda em Development Build. */
const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

let configured = false;

async function loadSeen(): Promise<Set<string>> {
  try {
    const raw = await AsyncStorage.getItem(SEEN_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

async function saveSeen(ids: Set<string>): Promise<void> {
  const arr = [...ids].slice(-MAX_SEEN);
  await AsyncStorage.setItem(SEEN_KEY, JSON.stringify(arr)).catch(() => undefined);
}

/** Roda o alerta para uma localização. Retorna quantos Posts novos foram alertados (0 no Expo Go). */
export async function runLostAlert(location: GeoLocation): Promise<number> {
  // No Expo Go a notificação local não é suportada — a seção no Feed cobre o alerta visualmente.
  if (isExpoGo) return 0;

  const nearby = await MapService.getPostsInBounds(location, RADIUS_M);
  const cutoff = Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000;
  const lost = nearby.filter((p) => p.status === PostStatus.LOST && p.createdAt.toMillis() >= cutoff);
  if (lost.length === 0) return 0;

  const seen = await loadSeen();
  const fresh = lost.filter((p) => !seen.has(p.id));
  if (fresh.length === 0) return 0;

  // Import dinâmico: o módulo só é carregado aqui (fora do Expo Go), evitando o crash de
  // auto-registro de push na inicialização.
  const Notifications = await import('expo-notifications');

  const current = await Notifications.getPermissionsAsync();
  const granted = current.granted || (await Notifications.requestPermissionsAsync()).granted;
  if (granted) {
    if (!configured) {
      configured = true;
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: false,
          shouldSetBadge: false,
        }),
      });
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('lost-alerts', {
          name: 'Alertas de perdidos',
          importance: Notifications.AndroidImportance.DEFAULT,
        });
      }
    }

    const first = fresh[0]!;
    await Notifications.scheduleNotificationAsync({
      content: {
        title:
          fresh.length === 1 ? 'Animal perdido perto de você' : `${fresh.length} animais perdidos por perto`,
        body:
          fresh.length === 1
            ? `"${first.nickname}" foi visto na sua região. Você pode ajudar a reencontrar.`
            : 'Abra o AniMap para ver os alertas na sua região.',
        data: { type: 'LOST_ALERT' },
      },
      trigger: null, // imediata
    });
  }

  fresh.forEach((p) => seen.add(p.id));
  await saveSeen(seen);
  return fresh.length;
}
