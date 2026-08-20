/**
 * Seed de desenvolvimento — popula o Firebase com usuários e Posts de exemplo para o Feed ter
 * conteúdo antes de existir criação de Post in-app. NUNCA rodar em produção.
 *
 * Uso: `npx tsx scripts/seed.ts`  (requer Email/Password habilitado e Firestore criado).
 * Escreve obedecendo às Security Rules (autentica como cada autor). Idempotente: se o usuário
 * já existe, apenas entra e NÃO recria os Posts.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  GeoPoint,
  getFirestore,
  increment,
  runTransaction,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';

import { PostStatus, Species, UserRole } from '../src/constants/enums';
import { computeGeohash, obfuscateLocation, type GeoLocation } from '../src/shared/utils/geo';

// ---- carrega .env manualmente (node não expõe EXPO_PUBLIC_*) ----
function loadEnv(): Record<string, string> {
  const raw = readFileSync(resolve(process.cwd(), '.env'), 'utf8');
  const out: Record<string, string> = {};
  for (const line of raw.split('\n')) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && m[1] && m[2] !== undefined) out[m[1]] = m[2].trim();
  }
  return out;
}

const env = loadEnv();
const app = initializeApp({
  apiKey: env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.EXPO_PUBLIC_FIREBASE_APP_ID,
});
const auth = getAuth(app);
const db = getFirestore(app);

const PASSWORD = 'animap123';

interface SeedPost {
  status: PostStatus;
  species: Species;
  nickname: string;
  caption: string;
  photos: string[];
  location: GeoLocation;
}

interface SeedUser {
  email: string;
  displayName: string;
  username: string;
  posts: SeedPost[];
}

// São Paulo — variação de bairros.
const SEED: SeedUser[] = [
  {
    email: 'victor@animap.dev',
    displayName: 'Victor Souza',
    username: 'victor.souza',
    posts: [
      {
        status: PostStatus.LOST,
        species: Species.DOG,
        nickname: 'Rex',
        caption: 'Corgi macho sumiu ontem à noite perto do metrô. Muito dócil, atende pelo nome 🙏',
        photos: ['https://images.unsplash.com/photo-1552053831-71594a27632d?w=800&q=80&auto=format&fit=crop'],
        location: { latitude: -23.546, longitude: -46.691 },
      },
    ],
  },
  {
    email: 'ong.patas@animap.dev',
    displayName: 'ONG Patas do Bem',
    username: 'ong.patas_do_bem',
    posts: [
      {
        status: PostStatus.ADOPTION,
        species: Species.CAT,
        nickname: 'Mingau',
        caption: 'Castrado, vacinado e vermifugado. ~2 anos, porte médio. Procura um lar responsável 💜',
        photos: ['https://images.unsplash.com/photo-1425082661705-1834bfd09dca?w=800&q=80&auto=format&fit=crop'],
        location: { latitude: -23.564, longitude: -46.689 },
      },
    ],
  },
  {
    email: 'marina@animap.dev',
    displayName: 'Marina Alves',
    username: 'marina.alves',
    posts: [
      {
        status: PostStatus.STREET,
        species: Species.DOG,
        nickname: 'Amarelo',
        caption: 'Vive aqui na praça há meses, super amigável. Deixo água e ração todo dia 🐾',
        photos: ['https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=800&q=80&auto=format&fit=crop'],
        location: { latitude: -23.571, longitude: -46.704 },
      },
      {
        status: PostStatus.FOUND,
        species: Species.CAT,
        nickname: 'Frajola',
        caption: 'Encontrei este gatinho preto e branco muito manso perto do parque. Alguém reconhece?',
        photos: ['https://images.unsplash.com/photo-1533738363-b7f9aef128ce?w=800&q=80&auto=format&fit=crop'],
        location: { latitude: -23.559, longitude: -46.698 },
      },
    ],
  },
];

async function ensureUser(u: SeedUser): Promise<boolean> {
  // retorna true se recém-criado (deve semear posts), false se já existia
  try {
    const cred = await createUserWithEmailAndPassword(auth, u.email, PASSWORD);
    const uid = cred.user.uid;
    await setDoc(doc(db, 'usernames', u.username), { userId: uid });
    await setDoc(doc(db, 'users', uid), {
      id: uid,
      displayName: u.displayName,
      username: u.username,
      role: UserRole.USER,
      isVerified: false,
      followersCount: 0,
      followingCount: 0,
      postsCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    if (error instanceof Error && 'code' in error && (error as { code: string }).code === 'auth/email-already-in-use') {
      await signInWithEmailAndPassword(auth, u.email, PASSWORD);
      return false;
    }
    throw error;
  }
}

async function seedPost(authorId: string, p: SeedPost): Promise<void> {
  const ref = doc(collection(db, 'posts'));
  const isSensitive = p.status === PostStatus.LOST || p.status === PostStatus.FOUND;
  const loc = isSensitive ? obfuscateLocation(p.location) : p.location;

  // Mesma transação da criação real (ADR-001): post + postsCount +1 + detalhe — casa com a
  // Security Rule endurecida (getAfter em users.postsCount).
  await runTransaction(db, async (tx) => {
    tx.set(ref, {
      id: ref.id,
      authorId,
      photos: p.photos,
      caption: p.caption,
      species: p.species,
      nickname: p.nickname,
      status: p.status,
      location: new GeoPoint(loc.latitude, loc.longitude),
      geohash: computeGeohash(loc),
      likesCount: 0,
      commentsCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    tx.update(doc(db, 'users', authorId), {
      postsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    if (isSensitive) {
      const lost: Record<string, unknown> = { postId: ref.id, lastSeenAt: serverTimestamp() };
      if (p.status === PostStatus.LOST) lost.contactPhone = '(11) 99999-0000';
      tx.set(doc(db, 'lostDetails', ref.id), lost);
    } else if (p.status === PostStatus.ADOPTION) {
      tx.set(doc(db, 'adoptionDetails', ref.id), {
        postId: ref.id,
        neutered: true,
        vaccinated: true,
        dewormed: true,
        responsibleUserId: authorId,
      });
    }
  });
  console.log(`  + post ${p.status} "${p.nickname}"`);
}

async function main(): Promise<void> {
  console.log(`Seeding project ${env.EXPO_PUBLIC_FIREBASE_PROJECT_ID}...`);
  for (const u of SEED) {
    const created = await ensureUser(u);
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error(`sem uid para ${u.email}`);
    console.log(`${created ? '✓ criado' : '· já existe'}: ${u.username}`);
    if (created) {
      for (const p of u.posts) await seedPost(uid, p);
    }
    await signOut(auth);
  }
  console.log('Seed concluído.');
  process.exit(0);
}

main().catch((e) => {
  console.error('Falha no seed:', e);
  process.exit(1);
});
