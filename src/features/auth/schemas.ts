import { z } from 'zod';

/**
 * Validação de entrada da autenticação (camada cliente — coding-standards §10/§11).
 * Limites de security.md §7. Username em lowercase (ADR-022): a reserva usa o valor normalizado.
 */
export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Mínimo de 3 caracteres')
  .max(30, 'Máximo de 30 caracteres')
  .regex(/^[a-z0-9._]+$/, 'Use apenas letras minúsculas, números, ponto e underline');

export const loginSchema = z.object({
  email: z.string().trim().email('E-mail inválido'),
  password: z.string().min(6, 'Mínimo de 6 caracteres'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const signUpSchema = z.object({
  displayName: z.string().trim().min(2, 'Informe seu nome').max(50, 'Máximo de 50 caracteres'),
  username: usernameSchema,
  email: z.string().trim().email('E-mail inválido'),
  password: z.string().min(6, 'Mínimo de 6 caracteres'),
});
export type SignUpInput = z.infer<typeof signUpSchema>;
