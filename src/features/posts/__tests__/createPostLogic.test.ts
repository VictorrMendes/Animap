import { PostStatus, LocationVisibility } from '@/constants/enums';
import { resolvePostLocation } from '@/features/posts/createPostLogic';
import { distanceBetweenMeters, type GeoLocation } from '@/shared/utils/geo';

const SP: GeoLocation = { latitude: -23.5505, longitude: -46.6333 };

describe('resolvePostLocation', () => {
  it('retorna null quando não há localização', () => {
    expect(resolvePostLocation(PostStatus.STREET, null)).toBeNull();
  });

  it('retorna null quando a visibilidade é HIDDEN', () => {
    expect(resolvePostLocation(PostStatus.ADOPTION, SP, LocationVisibility.HIDDEN)).toBeNull();
  });

  it('STREET mantém a coordenada exata', () => {
    const r = resolvePostLocation(PostStatus.STREET, SP);
    expect(r).not.toBeNull();
    expect(r?.latitude).toBe(SP.latitude);
    expect(r?.longitude).toBe(SP.longitude);
    expect(r?.geohash).toHaveLength(9);
  });

  it('LOST ofusca a coordenada em 100–300m (ADR-009)', () => {
    const r = resolvePostLocation(PostStatus.LOST, SP, LocationVisibility.APPROXIMATE, () => 0.5);
    expect(r).not.toBeNull();
    const d = distanceBetweenMeters(SP, { latitude: r!.latitude, longitude: r!.longitude });
    expect(d).toBeGreaterThanOrEqual(100 - 1);
    expect(d).toBeLessThanOrEqual(300 + 1);
  });

  it('FOUND também ofusca (nunca coordenada exata)', () => {
    const r = resolvePostLocation(PostStatus.FOUND, SP, LocationVisibility.APPROXIMATE, () => 0.3);
    expect(r?.latitude).not.toBe(SP.latitude);
  });
});
