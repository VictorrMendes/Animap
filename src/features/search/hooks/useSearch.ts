import { useState, useEffect } from 'react';
import { SearchService } from '../services/SearchService';
import type { User, Post } from '@/types';
import { Species, PostStatus } from '@/constants/enums';

export function useSearch() {
  const [query, setQuery] = useState('');
  const [species, setSpecies] = useState<Species | null>(null);
  const [status, setStatus] = useState<PostStatus | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        if (query.trim().length > 0) {
          setUsers(await SearchService.searchUsersByUsername(query));
          setPosts([]);
        } else if (species) {
          setPosts(await SearchService.searchPosts(species, status || undefined));
          setUsers([]);
        } else {
          setUsers([]);
          setPosts([]);
        }
      } catch {
        // busca é best-effort; falha de rede não deve quebrar a tela.
      } finally {
        setLoading(false);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [query, species, status]);

  return { query, setQuery, species, setSpecies, status, setStatus, users, posts, loading };
}
