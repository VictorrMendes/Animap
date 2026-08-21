// Boota o emulador do Firestore com JDK 17 e roda a suíte de Security Rules headless.
// O emulador exige Java 11+; o java default da máquina do dev é o 8. Se houver um JDK 17
// conhecido, usamos ele sem exigir que o dev mexa no PATH global.
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { delimiter } from 'node:path';

// firebase-tools 15.x exige Java 21+. JDK portátil conhecido (o java default da máquina é o 8).
const KNOWN_JDK = 'C:\\Users\\victo\\.jdks\\jdk-21.0.12+8';

const env = { ...process.env };
// Só sobrescreve se o JDK conhecido existir e o JAVA_HOME atual não parecer >=21.
if (existsSync(KNOWN_JDK) && !/jdk-(2[1-9]|[3-9]\d)/.test(env.JAVA_HOME || '')) {
  env.JAVA_HOME = KNOWN_JDK;
  env.PATH = `${KNOWN_JDK}\\bin${delimiter}${env.PATH}`;
}

// emulators:exec sobe o Firestore, exporta FIRESTORE_EMULATOR_HOST, roda o comando e derruba tudo.
const jest = 'npx jest --config jest.rules.config.js --runInBand';
// O comando precisa ir como UM argumento posicional; sem as aspas, o emulators:exec
// interpreta as flags do jest (ex.: --runInBand) como opções próprias.
const args = ['firebase-tools', 'emulators:exec', '--only', 'firestore', `"${jest}"`];

const res = spawnSync('npx', args, { stdio: 'inherit', env, shell: true });
process.exit(res.status ?? 1);
