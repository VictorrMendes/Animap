/**
 * Firestore Security Rules — suíte de testes contra o emulador (LOCAL-6).
 * Roda via `npm run test:rules` (boota o emulador com JDK 17 e executa headless).
 *
 * Cobre C2 (like counter binding), C3 (followersCount binding + hardening do self-update),
 * matchSuggestions (caseOwner-only + derivação), notifications (LOST_ALERT / self-notify),
 * usernames (unicidade) e as regras de posts (animalId proibido na criação / write-once,
 * createdAt fixado, status imutável). Cada bloco tem casos ALLOW e DENY.
 */
const { readFileSync } = require('node:fs');
const {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} = require('@firebase/rules-unit-testing');
const {
  doc, setDoc, updateDoc, getDoc, deleteDoc, writeBatch, serverTimestamp, Timestamp,
} = require('firebase/firestore');

const PROJECT_ID = 'animap-rules-test';
const OWNER = 'userOwner';
const A = 'userA';
const B = 'userB';
const C = 'userC';

// createdAt determinísticos para ordenar o par de match (postOwner é o mais antigo).
const T_OLD = Timestamp.fromMillis(1000);
const T_NEW = Timestamp.fromMillis(2000);
const POST_OWNER = 'postOwner'; // autor OWNER, mais antigo
const POST_B = 'postB';         // autor B, mais novo

let testEnv;

function userDoc(uid, extra = {}) {
  return {
    id: uid, displayName: 'Nome', username: uid.toLowerCase(),
    role: 'USER', isVerified: false,
    followersCount: 0, followingCount: 0, postsCount: 0,
    createdAt: T_OLD, updatedAt: T_OLD, ...extra,
  };
}
function postDoc(id, authorId, createdAt, extra = {}) {
  return {
    id, authorId, photos: ['p1'], caption: 'c', species: 'DOG', nickname: 'n',
    status: 'STREET', likesCount: 0, commentsCount: 0,
    createdAt, updatedAt: createdAt, ...extra,
  };
}
// janela de rate limit "fresca" para uma ação, escrita na mesma transação.
function freshWindow(count = 1) {
  return { windowStart: serverTimestamp(), count };
}

beforeAll(async () => {
  const host = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
  const [h, p] = host.split(':');
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: h, port: Number(p) },
  });
});

afterAll(async () => { if (testEnv) await testEnv.cleanup(); });

beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users', OWNER), userDoc(OWNER));
    await setDoc(doc(db, 'users', A), userDoc(A));
    await setDoc(doc(db, 'users', B), userDoc(B));
    await setDoc(doc(db, 'users', C), userDoc(C));
    await setDoc(doc(db, 'posts', POST_OWNER), postDoc(POST_OWNER, OWNER, T_OLD));
    await setDoc(doc(db, 'posts', POST_B), postDoc(POST_B, B, T_NEW));
  });
});

const as = (uid) => testEnv.authenticatedContext(uid).firestore();

// ----------------------------------------------------------------------------
describe('posts — create', () => {
  test('DENY: animalId presente na criação', async () => {
    const db = as(A);
    const batch = db.batch ? undefined : undefined; // placeholder to keep linters calm
    const b = writeBatch(db);
    b.set(doc(db, 'posts', 'pNew'), postDoc('pNew', A, serverTimestamp(), { animalId: 'x' }));
    b.update(doc(db, 'users', A), { postsCount: 1 });
    b.set(doc(db, 'rateLimits', A), { posts: freshWindow() });
    await assertFails(b.commit());
  });

  test('DENY: createdAt forjado (!= request.time)', async () => {
    const db = as(A);
    const b = writeBatch(db);
    b.set(doc(db, 'posts', 'pNew'), postDoc('pNew', A, T_OLD)); // timestamp fixo no passado
    b.update(doc(db, 'users', A), { postsCount: 1 });
    b.set(doc(db, 'rateLimits', A), { posts: freshWindow() });
    await assertFails(b.commit());
  });

  test('DENY: ADOPTION + HIDDEN com location gravada', async () => {
    const db = as(A);
    const b = writeBatch(db);
    b.set(doc(db, 'posts', 'pNew'), postDoc('pNew', A, serverTimestamp(), {
      status: 'ADOPTION', locationVisibility: 'HIDDEN', geohash: 'abc',
    }));
    b.update(doc(db, 'users', A), { postsCount: 1 });
    b.set(doc(db, 'rateLimits', A), { posts: freshWindow() });
    await assertFails(b.commit());
  });

  test('DENY: rate limit estourado (count > 10)', async () => {
    const db = as(A);
    const b = writeBatch(db);
    b.set(doc(db, 'posts', 'pNew'), postDoc('pNew', A, serverTimestamp()));
    b.update(doc(db, 'users', A), { postsCount: 1 });
    b.set(doc(db, 'rateLimits', A), { posts: freshWindow(11) });
    await assertFails(b.commit());
  });

  test('ALLOW: criação válida com postsCount +1 e janela fresca', async () => {
    const db = as(A);
    const b = writeBatch(db);
    b.set(doc(db, 'posts', 'pNew'), postDoc('pNew', A, serverTimestamp()));
    b.update(doc(db, 'users', A), { postsCount: 1 });
    b.set(doc(db, 'rateLimits', A), { posts: freshWindow() });
    await assertSucceeds(b.commit());
  });
});

describe('posts — author update', () => {
  test('ALLOW: autor edita caption', async () => {
    await assertSucceeds(updateDoc(doc(as(OWNER), 'posts', POST_OWNER), { caption: 'nova' }));
  });
  test('DENY: autor tenta mudar status (imutável — ADR-020)', async () => {
    await assertFails(updateDoc(doc(as(OWNER), 'posts', POST_OWNER), { status: 'LOST' }));
  });
  test('DENY: autor tenta adicionar animalId (write-once só via confirm)', async () => {
    await assertFails(updateDoc(doc(as(OWNER), 'posts', POST_OWNER), { animalId: 'a1' }));
  });
  test('DENY: não-autor tenta editar caption', async () => {
    await assertFails(updateDoc(doc(as(A), 'posts', POST_OWNER), { caption: 'hack' }));
  });
});

describe('likes — counter binding (C2)', () => {
  test('ALLOW: like cria doc + likesCount +1 na mesma transação', async () => {
    const db = as(A);
    const b = writeBatch(db);
    b.set(doc(db, 'likes', `${A}_POST_${POST_B}`), {
      userId: A, targetType: 'POST', targetId: POST_B, createdAt: serverTimestamp(),
    });
    b.update(doc(db, 'posts', POST_B), { likesCount: 1 });
    b.set(doc(db, 'rateLimits', A), { likes: freshWindow() });
    await assertSucceeds(b.commit());
  });

  test('DENY: likesCount +1 SEM criar o like doc', async () => {
    await assertFails(updateDoc(doc(as(A), 'posts', POST_B), { likesCount: 1 }));
  });

  test('ALLOW: unlike remove doc + likesCount -1', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'likes', `${A}_POST_${POST_B}`), {
        userId: A, targetType: 'POST', targetId: POST_B, createdAt: T_OLD,
      });
      await updateDoc(doc(db, 'posts', POST_B), { likesCount: 1 });
    });
    const db = as(A);
    const b = writeBatch(db);
    b.delete(doc(db, 'likes', `${A}_POST_${POST_B}`));
    b.update(doc(db, 'posts', POST_B), { likesCount: 0 });
    await assertSucceeds(b.commit());
  });

  test('DENY: likesCount +2 (fora de ±1)', async () => {
    const db = as(A);
    const b = writeBatch(db);
    b.set(doc(db, 'likes', `${A}_POST_${POST_B}`), {
      userId: A, targetType: 'POST', targetId: POST_B, createdAt: serverTimestamp(),
    });
    b.update(doc(db, 'posts', POST_B), { likesCount: 2 });
    b.set(doc(db, 'rateLimits', A), { likes: freshWindow() });
    await assertFails(b.commit());
  });
});

describe('follows — dupla contagem + hardening self-update (C3)', () => {
  test('ALLOW: follow atualiza followersCount(alvo) e followingCount(actor)', async () => {
    const db = as(A);
    const b = writeBatch(db);
    b.set(doc(db, 'follows', `${A}_${B}`), { followerId: A, followingId: B, createdAt: serverTimestamp() });
    b.update(doc(db, 'users', B), { followersCount: 1 });
    b.update(doc(db, 'users', A), { followingCount: 1 });
    b.set(doc(db, 'rateLimits', A), { follows: freshWindow() });
    await assertSucceeds(b.commit());
  });

  test('ALLOW: unfollow decrementa ambos os contadores', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'follows', `${A}_${B}`), { followerId: A, followingId: B, createdAt: T_OLD });
      await updateDoc(doc(db, 'users', B), { followersCount: 1 });
      await updateDoc(doc(db, 'users', A), { followingCount: 1 });
    });
    const db = as(A);
    const b = writeBatch(db);
    b.delete(doc(db, 'follows', `${A}_${B}`));
    b.update(doc(db, 'users', B), { followersCount: 0 });
    b.update(doc(db, 'users', A), { followingCount: 0 });
    await assertSucceeds(b.commit());
  });

  test('DENY: usuário infla o próprio followersCount (bump arbitrário)', async () => {
    await assertFails(updateDoc(doc(as(A), 'users', A), { followersCount: 5 }));
  });

  test('DENY: followersCount +1 do alvo SEM o follow doc', async () => {
    await assertFails(updateDoc(doc(as(A), 'users', B), { followersCount: 1 }));
  });

  test('DENY: usuário eleva o próprio role', async () => {
    await assertFails(updateDoc(doc(as(A), 'users', A), { role: 'ONG' }));
  });
});

describe('usernames — unicidade (ADR-022)', () => {
  test('ALLOW: reserva nova com userId próprio', async () => {
    await assertSucceeds(setDoc(doc(as(A), 'usernames', 'livre'), { userId: A }));
  });
  test('DENY: reservar username já existente (colisão)', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'usernames', 'taken'), { userId: A });
    });
    await assertFails(setDoc(doc(as(B), 'usernames', 'taken'), { userId: B }));
  });
  test('DENY: reservar apontando para outro userId', async () => {
    await assertFails(setDoc(doc(as(A), 'usernames', 'outro'), { userId: B }));
  });
});

describe('notifications', () => {
  test('DENY: type LOST_ALERT (ADR-021)', async () => {
    const db = as(A);
    const b = writeBatch(db);
    b.set(doc(db, 'likes', `${A}_POST_${POST_B}`), {
      userId: A, targetType: 'POST', targetId: POST_B, createdAt: serverTimestamp(),
    });
    b.update(doc(db, 'posts', POST_B), { likesCount: 1 });
    b.set(doc(db, 'rateLimits', A), { likes: freshWindow() });
    b.set(doc(db, 'notifications', 'n1'), {
      recipientId: B, actorId: A, type: 'LOST_ALERT', postId: POST_B,
      read: false, createdAt: serverTimestamp(),
    });
    await assertFails(b.commit());
  });

  test('DENY: notificar a si mesmo', async () => {
    const db = as(A);
    const b = writeBatch(db);
    b.set(doc(db, 'notifications', 'n2'), {
      recipientId: A, actorId: A, type: 'LIKE', postId: POST_B,
      read: false, createdAt: serverTimestamp(),
    });
    await assertFails(b.commit());
  });

  test('ALLOW: LIKE notification junto do like (existsAfter)', async () => {
    const db = as(A);
    const b = writeBatch(db);
    b.set(doc(db, 'likes', `${A}_POST_${POST_B}`), {
      userId: A, targetType: 'POST', targetId: POST_B, createdAt: serverTimestamp(),
    });
    b.update(doc(db, 'posts', POST_B), { likesCount: 1 });
    b.set(doc(db, 'rateLimits', A), { likes: freshWindow() });
    b.set(doc(db, 'notifications', 'n3'), {
      recipientId: B, actorId: A, type: 'LIKE', postId: POST_B,
      read: false, createdAt: serverTimestamp(),
    });
    await assertSucceeds(b.commit());
  });

  test('ALLOW: destinatário apaga própria notificação (pruneOld)', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'notifications', 'nDel'), {
        recipientId: B, actorId: A, type: 'LIKE', read: true,
      });
    });
    const db = as(B);
    await assertSucceeds(deleteDoc(doc(db, 'notifications', 'nDel')));
  });

  test('DENY: terceiro apaga notificação alheia', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'notifications', 'nDel2'), {
        recipientId: B, actorId: A, type: 'LIKE', read: true,
      });
    });
    const db = as(A);
    await assertFails(deleteDoc(doc(db, 'notifications', 'nDel2')));
  });
});

describe('matchSuggestions — caseOwner-only + derivação (ADR-019)', () => {
  const SID = `${POST_OWNER}_${POST_B}`;

  test('ALLOW: propor com caseOwnerId derivado (autor do post mais antigo)', async () => {
    await assertSucceeds(setDoc(doc(as(A), 'matchSuggestions', SID), {
      id: SID, postAId: POST_OWNER, postBId: POST_B, proposedBy: A,
      caseOwnerId: OWNER, status: 'PENDING', createdAt: serverTimestamp(),
    }));
  });

  test('DENY: proposer se declara caseOwnerId (auto-confirm attack)', async () => {
    await assertFails(setDoc(doc(as(A), 'matchSuggestions', SID), {
      id: SID, postAId: POST_OWNER, postBId: POST_B, proposedBy: A,
      caseOwnerId: A, status: 'PENDING', createdAt: serverTimestamp(),
    }));
  });

  test('ALLOW: caseOwner confirma (status -> CONFIRMED)', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'matchSuggestions', SID), {
        id: SID, postAId: POST_OWNER, postBId: POST_B, proposedBy: A,
        caseOwnerId: OWNER, status: 'PENDING', createdAt: T_OLD,
      });
    });
    await assertSucceeds(updateDoc(doc(as(OWNER), 'matchSuggestions', SID), {
      status: 'CONFIRMED', resolvedAt: serverTimestamp(),
    }));
  });

  test('DENY: não-caseOwner tenta confirmar', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'matchSuggestions', SID), {
        id: SID, postAId: POST_OWNER, postBId: POST_B, proposedBy: A,
        caseOwnerId: OWNER, status: 'PENDING', createdAt: T_OLD,
      });
    });
    await assertFails(updateDoc(doc(as(A), 'matchSuggestions', SID), {
      status: 'CONFIRMED', resolvedAt: serverTimestamp(),
    }));
  });

  test('ALLOW (E2E): fluxo completo propose -> resolve (CONFIRMED) gerando Animal e Eventos', async () => {
    // 1. Proposer (A) propõe match
    const dbA = as(A);
    const b = writeBatch(dbA);
    b.set(doc(dbA, 'matchSuggestions', SID), {
      id: SID, postAId: POST_OWNER, postBId: POST_B, proposedBy: A,
      caseOwnerId: OWNER, status: 'PENDING', createdAt: serverTimestamp(),
    });
    // Simula a notificação gerada na mesma transação
    b.set(doc(dbA, 'notifications', 'notif1'), {
      id: 'notif1', recipientId: OWNER, type: 'ANIMAL_MATCH_SUGGESTION',
      actorId: A, postId: POST_OWNER, matchSuggestionId: SID,
      read: false, createdAt: serverTimestamp()
    });
    await assertSucceeds(b.commit());

    // 2. caseOwner (OWNER) resolve match (CONFIRMED) na mesma transação
    const dbOwner = as(OWNER);
    const b2 = writeBatch(dbOwner);
    
    // Atualiza a sugestão
    b2.update(doc(dbOwner, 'matchSuggestions', SID), {
      status: 'CONFIRMED', resolvedAt: serverTimestamp()
    });
    
    // Cria o Animal
    const animalId = 'anim1';
    b2.set(doc(dbOwner, 'animals', animalId), {
      id: animalId, species: 'DOG', knownNicknames: ['n'], linkedPosts: [POST_OWNER, POST_B],
      status: 'STREET', caseOwnerId: OWNER, createdAt: serverTimestamp(), updatedAt: serverTimestamp()
    });
    
    // Vincula o animalId nos Posts
    b2.update(doc(dbOwner, 'posts', POST_OWNER), { animalId });
    b2.update(doc(dbOwner, 'posts', POST_B), { animalId });
    
    // Cria os eventos na Timeline
    b2.set(doc(dbOwner, 'animals', animalId, 'events', 'ev1'), {
      id: 'ev1', animalId, type: 'POST', postId: POST_OWNER, description: 'Post vinculado', occurredAt: serverTimestamp()
    });
    b2.set(doc(dbOwner, 'animals', animalId, 'events', 'ev2'), {
      id: 'ev2', animalId, type: 'POST', postId: POST_B, description: 'Post vinculado', occurredAt: serverTimestamp()
    });
    
    await assertSucceeds(b2.commit());
  });
});

describe('savedPosts', () => {
  test('ALLOW: salvar com id determinístico próprio', async () => {
    await assertSucceeds(setDoc(doc(as(A), 'savedPosts', `${A}_${POST_B}`), {
      id: `${A}_${POST_B}`, userId: A, postId: POST_B, createdAt: serverTimestamp(),
    }));
  });
  test('DENY: salvar em nome de outro usuário', async () => {
    await assertFails(setDoc(doc(as(A), 'savedPosts', `${B}_${POST_B}`), {
      id: `${B}_${POST_B}`, userId: B, postId: POST_B, createdAt: serverTimestamp(),
    }));
  });
});
