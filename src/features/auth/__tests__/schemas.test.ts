import { signUpSchema, usernameSchema } from '@/features/auth/schemas';

describe('usernameSchema (ADR-022 / security.md §7)', () => {
  it('normaliza para lowercase (reserva é sempre em minúsculo)', () => {
    expect(usernameSchema.parse('Victor.Souza')).toBe('victor.souza');
  });

  it('aceita letras, números, ponto e underline', () => {
    expect(usernameSchema.parse('ong_patas.01')).toBe('ong_patas.01');
  });

  it('rejeita caracteres inválidos (espaço, acento, símbolo)', () => {
    expect(usernameSchema.safeParse('victor souza').success).toBe(false);
    expect(usernameSchema.safeParse('joão').success).toBe(false);
    expect(usernameSchema.safeParse('a@b').success).toBe(false);
  });

  it('respeita os limites de tamanho (3–30)', () => {
    expect(usernameSchema.safeParse('ab').success).toBe(false);
    expect(usernameSchema.safeParse('a'.repeat(31)).success).toBe(false);
    expect(usernameSchema.safeParse('a'.repeat(30)).success).toBe(true);
  });
});

describe('signUpSchema', () => {
  it('valida um cadastro completo e normaliza o username', () => {
    const parsed = signUpSchema.parse({
      displayName: 'Victor Souza',
      username: 'Victor_Souza',
      email: 'victor@email.com',
      password: 'segredo123',
    });
    expect(parsed.username).toBe('victor_souza');
    expect(parsed.email).toBe('victor@email.com');
  });

  it('rejeita senha curta e e-mail inválido', () => {
    expect(
      signUpSchema.safeParse({
        displayName: 'X',
        username: 'xy',
        email: 'nope',
        password: '123',
      }).success,
    ).toBe(false);
  });
});
