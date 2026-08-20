/**
 * Tempo relativo curto para o Feed ("agora", "há 40min", "há 2h", "há 1d").
 * Função pura (now injetável) — testável de forma determinística.
 */
const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

export function relativeTime(from: Date, now: Date = new Date()): string {
  const seconds = Math.max(0, Math.floor((now.getTime() - from.getTime()) / 1000));

  if (seconds < MINUTE) return 'agora';
  if (seconds < HOUR) return `há ${Math.floor(seconds / MINUTE)}min`;
  if (seconds < DAY) return `há ${Math.floor(seconds / HOUR)}h`;
  if (seconds < WEEK) return `há ${Math.floor(seconds / DAY)}d`;

  const dd = String(from.getDate()).padStart(2, '0');
  const mm = String(from.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${from.getFullYear()}`;
}
