import { followId } from '@/features/followers/followId';

describe('followId', () => {
  it('monta {followerId}_{followingId}', () => {
    expect(followId('a', 'b')).toBe('a_b');
  });

  it('é direcional (a→b difere de b→a)', () => {
    expect(followId('a', 'b')).not.toBe(followId('b', 'a'));
  });
});
