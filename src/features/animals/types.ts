/**
 * Tipos do domínio Animal — entidade derivada (só nasce via confirmação de match, ADR-018).
 * Fonte da verdade: docs/data-model.md §8/§9.
 */
import type { Timestamp } from 'firebase/firestore';

import type { AnimalStatus, MatchSuggestionStatus, Species } from '@/constants/enums';

/** matchSuggestions/{postAId}_{postBId} — postA = Post mais antigo (ADR-019). */
export interface MatchSuggestion {
  id: string;
  postAId: string;
  postBId: string;
  proposedBy: string;
  /** Derivado, nunca escolhido pelo cliente (ADR-019). Só ele resolve. */
  caseOwnerId: string;
  confidence?: number;
  status: MatchSuggestionStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  resolvedAt?: Timestamp;
}

/** Animal consolidado (data-model §9). `knownNicknames` é lista — nunca um nome oficial. */
export interface Animal {
  id: string;
  species: Species;
  knownNicknames: string[];
  linkedPosts: string[];
  /** Estado consolidado, independente do Post (ADR-008). */
  status: AnimalStatus;
  caseOwnerId: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
