/**
 * Exibição do domínio Animal — labels e cores por status/evento (design-system §4/§15).
 * Cores sempre via tokens (nunca hex solto no componente).
 */
import { AnimalEventType, AnimalStatus } from '@/constants/enums';
import { colors } from '@/theme/tokens';

export const animalStatusDisplay: Record<AnimalStatus, { label: string; color: string }> = {
  [AnimalStatus.STREET]: { label: 'De rua', color: colors.statusStreet },
  [AnimalStatus.LOST]: { label: 'Perdido', color: colors.statusLost },
  [AnimalStatus.FOUND]: { label: 'Encontrado', color: colors.statusFound },
  [AnimalStatus.AVAILABLE_FOR_ADOPTION]: { label: 'Para adoção', color: colors.statusAdoption },
  [AnimalStatus.ADOPTED]: { label: 'Adotado', color: colors.statusAdopted },
  [AnimalStatus.IN_FOSTER]: { label: 'Lar temporário', color: colors.statusFoster },
  [AnimalStatus.OWNED]: { label: 'Com tutor', color: colors.primary },
  [AnimalStatus.DECEASED]: { label: 'Falecido', color: colors.textDisabled },
};

export const animalEventDisplay: Record<AnimalEventType, { icon: string; color: string }> = {
  [AnimalEventType.POST]: { icon: 'link', color: colors.primary },
  [AnimalEventType.STATUS_CHANGE]: { icon: 'sync', color: colors.blue },
  [AnimalEventType.ONG_UPDATE]: { icon: 'campaign', color: colors.purple },
  [AnimalEventType.VACCINATION]: { icon: 'vaccines', color: colors.success },
  [AnimalEventType.ADOPTION]: { icon: 'home', color: colors.statusAdopted },
  [AnimalEventType.FOSTER]: { icon: 'volunteer_activism', color: colors.amber },
};
