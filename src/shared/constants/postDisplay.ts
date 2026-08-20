/**
 * Mapas de exibição de vocabulário fechado → UI (design-system §15).
 * StatusBadge usa cor semântica + ícone Material Symbols; SpeciesChip usa emoji + rótulo PT.
 */
import { PostStatus, Species } from '@/constants/enums';
import { colors } from '@/theme/tokens';

export const statusDisplay: Record<PostStatus, { icon: string; label: string; color: string }> = {
  [PostStatus.STREET]: { icon: 'emoji_nature', label: 'RUA', color: colors.statusStreet },
  [PostStatus.LOST]: { icon: 'error', label: 'PERDIDO', color: colors.statusLost },
  [PostStatus.FOUND]: { icon: 'pets', label: 'ENCONTRADO', color: colors.statusFound },
  [PostStatus.ADOPTION]: { icon: 'favorite', label: 'ADOÇÃO', color: colors.statusAdoption },
};

// Emojis exatos da tabela do design-system §15 (cobre todos os valores de Species).
export const speciesDisplay: Record<Species, { emoji: string; label: string }> = {
  [Species.DOG]: { emoji: '🐶', label: 'Cão' },
  [Species.CAT]: { emoji: '🐱', label: 'Gato' },
  [Species.BIRD]: { emoji: '🐦', label: 'Ave' },
  [Species.RABBIT]: { emoji: '🐰', label: 'Coelho' },
  [Species.HORSE]: { emoji: '🐴', label: 'Cavalo' },
  [Species.COW]: { emoji: '🐮', label: 'Vaca' },
  [Species.GOAT]: { emoji: '🐐', label: 'Cabra' },
  [Species.SHEEP]: { emoji: '🐑', label: 'Ovelha' },
  [Species.PIG]: { emoji: '🐷', label: 'Porco' },
  [Species.TURTLE]: { emoji: '🐢', label: 'Tartaruga' },
  [Species.REPTILE]: { emoji: '🦎', label: 'Réptil' },
  [Species.FISH]: { emoji: '🐟', label: 'Peixe' },
  [Species.OTHER]: { emoji: '🐾', label: 'Outro' },
};
