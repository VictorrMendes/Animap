/**
 * StorageService — upload de imagens no **Cloudinary** (Infrastructure Layer).
 * Comprime/redimensiona antes de enviar (performance.md §4). Upload é **unsigned** via
 * Upload Preset (services.md §5): nenhum API Secret vive no app — seria exposto no bundle.
 * Interface idêntica à anterior (Firebase Storage) — PostService/UI não mudam.
 */
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

const CLOUD_NAME = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

const MAX_WIDTH = 1080;
const COMPRESSION = 0.7;

interface CloudinaryResponse {
  secure_url?: string;
  error?: { message?: string };
}

async function compressToJpeg(uri: string): Promise<string> {
  const result = await manipulateAsync(uri, [{ resize: { width: MAX_WIDTH } }], {
    compress: COMPRESSION,
    format: SaveFormat.JPEG,
  });
  return result.uri;
}

async function uploadOne(localUri: string, folder: string, filename: string): Promise<string> {
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    throw new Error('Cloudinary não configurado (defina EXPO_PUBLIC_CLOUDINARY_* no .env).');
  }

  const compressed = await compressToJpeg(localUri);

  const form = new FormData();
  // Em React Native, um arquivo é anexado como { uri, type, name }.
  form.append('file', { uri: compressed, type: 'image/jpeg', name: filename } as unknown as Blob);
  form.append('upload_preset', UPLOAD_PRESET);
  form.append('folder', folder);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
    method: 'POST',
    body: form,
  });

  const json = (await response.json()) as CloudinaryResponse;
  if (!response.ok || !json.secure_url) {
    throw new Error(json.error?.message ?? `Falha no upload da imagem (HTTP ${response.status}).`);
  }
  return json.secure_url;
}

export const StorageService = {
  /** Comprime e envia as fotos ao Cloudinary; retorna as URLs seguras na ordem recebida. */
  async uploadPostPhotos(userId: string, postId: string, localUris: string[]): Promise<string[]> {
    const folder = `animap/posts/${userId}/${postId}`;
    const urls: string[] = [];
    let index = 0;
    for (const uri of localUris) {
      urls.push(await uploadOne(uri, folder, `${index}.jpg`));
      index += 1;
    }
    return urls;
  },
};
