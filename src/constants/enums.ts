/**
 * Enums de domínio — vocabulário fechado (ADR-007).
 * Fonte da verdade: docs/data-model.md §3. Valores sempre UPPER_SNAKE_CASE.
 * Nunca usar string livre nem union em minúsculo para estes conceitos.
 */

export enum Species {
  DOG = 'DOG',
  CAT = 'CAT',
  BIRD = 'BIRD',
  RABBIT = 'RABBIT',
  HORSE = 'HORSE',
  COW = 'COW',
  GOAT = 'GOAT',
  SHEEP = 'SHEEP',
  PIG = 'PIG',
  TURTLE = 'TURTLE',
  REPTILE = 'REPTILE',
  FISH = 'FISH',
  OTHER = 'OTHER',
}

export enum PostStatus {
  STREET = 'STREET',
  LOST = 'LOST',
  FOUND = 'FOUND',
  ADOPTION = 'ADOPTION',
}

export enum AnimalStatus {
  STREET = 'STREET',
  LOST = 'LOST',
  FOUND = 'FOUND',
  AVAILABLE_FOR_ADOPTION = 'AVAILABLE_FOR_ADOPTION',
  ADOPTED = 'ADOPTED',
  IN_FOSTER = 'IN_FOSTER',
  OWNED = 'OWNED',
  DECEASED = 'DECEASED',
}

export enum UserRole {
  USER = 'USER',
  ONG = 'ONG',
  VET_CLINIC = 'VET_CLINIC',
  FOSTER = 'FOSTER',
}

export enum AnimalEventType {
  POST = 'POST',
  STATUS_CHANGE = 'STATUS_CHANGE',
  ONG_UPDATE = 'ONG_UPDATE',
  VACCINATION = 'VACCINATION',
  ADOPTION = 'ADOPTION',
  FOSTER = 'FOSTER',
}

export enum MatchSuggestionStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  REJECTED = 'REJECTED',
  SNOOZED = 'SNOOZED',
}

export enum LocationVisibility {
  EXACT = 'EXACT',
  APPROXIMATE = 'APPROXIMATE',
  HIDDEN = 'HIDDEN',
}

export enum Size {
  SMALL = 'SMALL',
  MEDIUM = 'MEDIUM',
  LARGE = 'LARGE',
}

export enum LikeTargetType {
  POST = 'POST',
  COMMENT = 'COMMENT',
}

export enum NotificationType {
  LIKE = 'LIKE',
  COMMENT = 'COMMENT',
  FOLLOW = 'FOLLOW',
  /** Reservado para a Fase 2 — NUNCA persistido em `notifications` no MVP (ADR-021). */
  LOST_ALERT = 'LOST_ALERT',
  ANIMAL_MATCH_SUGGESTION = 'ANIMAL_MATCH_SUGGESTION',
}
