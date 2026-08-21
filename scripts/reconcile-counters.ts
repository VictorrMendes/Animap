import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import * as path from 'path';

/**
 * Script de Reconciliação de Contadores Desnormalizados (LOCAL-7).
 * Este script deve ser rodado sob demanda para corrigir os contadores desnormalizados
 * de `users` e `posts` (likesCount, commentsCount, postsCount, followersCount, followingCount),
 * evitando divergências silenciosas em caso de falha nas transactions do client-side.
 * 
 * Uso:
 * 1. Obtenha a service account json do projeto Firebase.
 * 2. Salve como `service-account.json` na raiz.
 * 3. npx ts-node scripts/reconcile-counters.ts
 */

const serviceAccountPath = path.resolve(__dirname, '../service-account.json');

try {
  const serviceAccount = require(serviceAccountPath);
  initializeApp({
    credential: cert(serviceAccount)
  });
} catch (e) {
  console.error("ERRO: O arquivo service-account.json não foi encontrado ou é inválido.");
  console.error("Crie o arquivo na raiz do projeto contendo as chaves administrativas do Firebase para executar a reconciliação.");
  process.exit(1);
}

const db = getFirestore();

async function runReconciliation() {
  console.log("Iniciando reconciliação de contadores...");

  // 1. Reconciliar contadores de Usuários
  console.log("-> Checando `users` (postsCount, followersCount, followingCount)...");
  const usersSnap = await db.collection('users').get();
  let usersFixed = 0;

  for (const doc of usersSnap.docs) {
    const data = doc.data();
    
    // Contar posts
    const postsSnap = await db.collection('posts').where('authorId', '==', doc.id).count().get();
    const realPostsCount = postsSnap.data().count;

    // Contar followers
    const followersSnap = await db.collection('follows').where('followingId', '==', doc.id).count().get();
    const realFollowersCount = followersSnap.data().count;

    // Contar following
    const followingSnap = await db.collection('follows').where('followerId', '==', doc.id).count().get();
    const realFollowingCount = followingSnap.data().count;

    const updates: Record<string, number> = {};
    if (data.postsCount !== realPostsCount) updates.postsCount = realPostsCount;
    if (data.followersCount !== realFollowersCount) updates.followersCount = realFollowersCount;
    if (data.followingCount !== realFollowingCount) updates.followingCount = realFollowingCount;

    if (Object.keys(updates).length > 0) {
      console.log(`Corrigindo usuário ${doc.id}:`, updates);
      await doc.ref.update(updates);
      usersFixed++;
    }
  }

  // 2. Reconciliar contadores de Posts
  console.log(`-> Checando \`posts\` (likesCount, commentsCount)... Usuários corrigidos: ${usersFixed}`);
  const postsListSnap = await db.collection('posts').get();
  let postsFixed = 0;

  for (const doc of postsListSnap.docs) {
    const data = doc.data();

    // likes usa {targetType, targetId} — NÃO tem campo postId (data-model §12).
    const likesSnap = await db.collection('likes')
      .where('targetType', '==', 'POST')
      .where('targetId', '==', doc.id)
      .count().get();
    const realLikesCount = likesSnap.data().count;

    const commentsSnap = await db.collection('comments').where('postId', '==', doc.id).count().get();
    const realCommentsCount = commentsSnap.data().count;

    const updates: Record<string, number> = {};
    if (data.likesCount !== realLikesCount) updates.likesCount = realLikesCount;
    if (data.commentsCount !== realCommentsCount) updates.commentsCount = realCommentsCount;

    if (Object.keys(updates).length > 0) {
      console.log(`Corrigindo post ${doc.id}:`, updates);
      await doc.ref.update(updates);
      postsFixed++;
    }
  }

  console.log(`Reconciliação concluída! Posts corrigidos: ${postsFixed}`);
  process.exit(0);
}

runReconciliation().catch(console.error);
