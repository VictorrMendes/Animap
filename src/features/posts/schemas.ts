import { z } from 'zod';

// Campos de texto do formulário de criação (limites de security.md §7).
// status/species/fotos são controlados por seletores na UI e validados na tela.
export const createPostFormSchema = z.object({
  nickname: z.string().trim().min(1, 'Informe um apelido').max(30, 'Máximo de 30 caracteres'),
  caption: z.string().trim().max(2200, 'Máximo de 2200 caracteres'),
});
export type CreatePostForm = z.infer<typeof createPostFormSchema>;
