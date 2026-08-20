/**
 * Tokens do Design System em valores brutos, para uso em estilos que o NativeWind não cobre
 * bem (gradientes, sombras nativas, props de cor de bibliotecas). Espelham 1:1 tailwind.config.js
 * e docs/design-system.md / mockups/animap.css — manter os dois em sincronia.
 */
import type { PostStatus } from '@/constants/enums';

export const colors = {
  primary: '#2E7D32',
  primaryLight: '#66BB6A',
  primaryDark: '#1B5E20',
  blue: '#42A5F5',
  purple: '#7E57C2',
  amber: '#FFB300',
  background: '#F7F7F5',
  surface: '#FFFFFF',
  border: '#E5E7EB',
  divider: '#ECECEC',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  textDisabled: '#9CA3AF',
  textInverse: '#FFFFFF',
  success: '#4CAF50',
  warning: '#FB8C00',
  error: '#E53935',
  info: '#2196F3',
  statusStreet: '#2E7D32',
  statusLost: '#E53935',
  statusFound: '#42A5F5',
  statusAdoption: '#7E57C2',
  statusFoster: '#FFB300',
  statusAdopted: '#9CA3AF',
} as const;

/** Grid de 8 (design-system §6). */
export const spacing = {
  1: 4,
  2: 8,
  3: 16,
  4: 24,
  5: 32,
  6: 40,
  7: 48,
  8: 64,
} as const;

export const radius = {
  chip: 999,
  btn: 16,
  input: 14,
  card: 20,
  sheet: 28,
  dialog: 24,
} as const;

/** Sombras discretas (design-system §8) — Elevation 1/2/3. */
export const elevation = {
  1: {
    shadowColor: '#101828',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  2: {
    shadowColor: '#101828',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  3: {
    shadowColor: '#101828',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 6,
  },
} as const;

/** Cor semântica por status de Post (design-system §4). */
export const postStatusColor: Record<PostStatus, string> = {
  STREET: colors.statusStreet,
  LOST: colors.statusLost,
  FOUND: colors.statusFound,
  ADOPTION: colors.statusAdoption,
};
