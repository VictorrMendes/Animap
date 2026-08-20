import {
  computeGeohash,
  distanceBetweenMeters,
  GEOHASH_PRECISION,
  obfuscateLocation,
  type GeoLocation,
} from '@/shared/utils/geo';

// Praça da Sé, São Paulo.
const SP: GeoLocation = { latitude: -23.5505, longitude: -46.6333 };

describe('computeGeohash', () => {
  it('gera geohash na precisão oficial de 9 caracteres (ADR-014)', () => {
    expect(computeGeohash(SP)).toHaveLength(GEOHASH_PRECISION);
  });

  it('é determinístico para a mesma coordenada', () => {
    expect(computeGeohash(SP)).toBe(computeGeohash({ ...SP }));
  });

  it('difere para coordenadas distantes', () => {
    const rio: GeoLocation = { latitude: -22.9068, longitude: -43.1729 };
    expect(computeGeohash(SP)).not.toBe(computeGeohash(rio));
  });
});

describe('obfuscateLocation (ADR-009)', () => {
  it('desloca o ponto entre 100m e 300m da origem', () => {
    // varre vários valores de rng determinísticos
    for (let i = 0; i <= 10; i++) {
      const r = i / 10;
      const obf = obfuscateLocation(SP, () => r);
      const d = distanceBetweenMeters(SP, obf);
      expect(d).toBeGreaterThanOrEqual(100 - 1);
      expect(d).toBeLessThanOrEqual(300 + 1);
    }
  });

  it('nunca retorna a coordenada exata', () => {
    const obf = obfuscateLocation(SP, () => 0.42);
    expect(obf.latitude).not.toBe(SP.latitude);
    expect(obf.longitude).not.toBe(SP.longitude);
  });

  it('é estável para o mesmo rng (offset reproduzível)', () => {
    const a = obfuscateLocation(SP, () => 0.7);
    const b = obfuscateLocation(SP, () => 0.7);
    expect(a).toEqual(b);
  });
});
