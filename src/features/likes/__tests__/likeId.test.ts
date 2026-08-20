import { LikeTargetType } from '@/constants/enums';
import { likeId } from '@/features/likes/likeId';

describe('likeId', () => {
  it('monta o id determinístico {userId}_{targetType}_{targetId}', () => {
    expect(likeId('u1', LikeTargetType.POST, 'p1')).toBe('u1_POST_p1');
  });

  it('é estável (mesma entrada → mesmo id)', () => {
    expect(likeId('u1', LikeTargetType.POST, 'p1')).toBe(likeId('u1', LikeTargetType.POST, 'p1'));
  });

  it('distingue POST de COMMENT', () => {
    expect(likeId('u1', LikeTargetType.COMMENT, 'c1')).toBe('u1_COMMENT_c1');
  });
});
