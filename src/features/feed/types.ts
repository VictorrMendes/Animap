import type { Post, User } from '@/types';

/** Item do Feed: o Post + o autor já resolvido (o join de autor é feito no FeedService). */
export interface FeedItem {
  post: Post;
  author: User;
}
