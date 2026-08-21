/**
 * Config isolada para os testes de Firestore Security Rules (roda no emulador, ambiente node).
 * transform: {} evita o babel do app (nativewind/reanimated) — firebase e rules-unit-testing são
 * consumidos como CommonJS puro sob Node.
 */
module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/firestore.rules.test.js'],
  transform: {},
  testTimeout: 20000,
};
