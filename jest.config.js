/**
 * Ciclo 1: testes TDD focados em regras de domínio puras (TypeScript).
 * Preset jest-expo garante transform correto caso um teste importe libs do ecossistema Expo/RN.
 */
module.exports = {
  preset: 'jest-expo',
  testMatch: ['**/__tests__/**/*.test.ts', '**/*.test.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};
