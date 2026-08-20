import { relativeTime } from '@/shared/utils/time';

const now = new Date('2026-07-05T12:00:00Z');

describe('relativeTime', () => {
  it('"agora" para menos de 1 minuto', () => {
    expect(relativeTime(new Date('2026-07-05T11:59:30Z'), now)).toBe('agora');
  });

  it('minutos ("há Nmin")', () => {
    expect(relativeTime(new Date('2026-07-05T11:20:00Z'), now)).toBe('há 40min');
  });

  it('horas ("há Nh")', () => {
    expect(relativeTime(new Date('2026-07-05T10:00:00Z'), now)).toBe('há 2h');
  });

  it('dias ("há Nd")', () => {
    expect(relativeTime(new Date('2026-07-04T12:00:00Z'), now)).toBe('há 1d');
  });

  it('data absoluta para mais de uma semana', () => {
    expect(relativeTime(new Date('2026-06-01T12:00:00Z'), now)).toBe('01/06/2026');
  });

  it('nunca retorna tempo negativo (relógio adiantado)', () => {
    expect(relativeTime(new Date('2026-07-05T12:05:00Z'), now)).toBe('agora');
  });
});
