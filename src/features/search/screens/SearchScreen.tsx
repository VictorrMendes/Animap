import { FlashList } from '@shopify/flash-list';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PostStatus, Species } from '@/constants/enums';
import { Chip } from '@/shared/components/Chip';
import { EmptyState } from '@/shared/components/EmptyState';
import { SearchBar } from '@/shared/components/SearchBar';
import { UserAvatar } from '@/shared/components/UserAvatar';
import { speciesDisplay, statusDisplay } from '@/shared/constants/postDisplay';
import { colors } from '@/theme/tokens';

import { useSearch } from '../hooks/useSearch';

export function SearchScreen() {
  const router = useRouter();
  const { query, setQuery, species, setSpecies, status, setStatus, users, posts, loading } = useSearch();

  const hasFilter = query.trim().length > 0 || species !== null;

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      <View className="gap-4 border-b border-divider p-4">
        <SearchBar value={query} onChangeText={setQuery} placeholder="Buscar usuários..." />
        <View className="flex-row flex-wrap gap-2">
          <Chip
            label="🐶 Cães"
            active={species === Species.DOG}
            onPress={() => setSpecies(species === Species.DOG ? null : Species.DOG)}
          />
          <Chip
            label="🐱 Gatos"
            active={species === Species.CAT}
            onPress={() => setSpecies(species === Species.CAT ? null : Species.CAT)}
          />
          <Chip
            label="Perdidos"
            active={status === PostStatus.LOST}
            onPress={() => setStatus(status === PostStatus.LOST ? null : PostStatus.LOST)}
          />
          <Chip
            label="Adoção"
            active={status === PostStatus.ADOPTION}
            onPress={() => setStatus(status === PostStatus.ADOPTION ? null : PostStatus.ADOPTION)}
          />
        </View>
      </View>

      {loading ? (
        <ActivityIndicator className="mt-8" color={colors.primary} />
      ) : users.length > 0 ? (
        <FlashList
          data={users}
          keyExtractor={(u) => u.id}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push({ pathname: '/(app)/user/[id]', params: { id: item.id } })}
              className="flex-row items-center gap-3 border-b border-divider px-4 py-3"
            >
              <UserAvatar uri={item.avatarUrl} size={40} verified={item.isVerified} />
              <View className="flex-1">
                <Text className="font-semibold text-[15px] text-text-primary">{item.displayName}</Text>
                <Text className="text-[13px] text-text-secondary">@{item.username}</Text>
              </View>
            </Pressable>
          )}
        />
      ) : posts.length > 0 ? (
        <FlashList
          data={posts}
          numColumns={2}
          keyExtractor={(p) => p.id}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push({ pathname: '/(app)/post/[id]', params: { id: item.id } })}
              className="flex-1 p-1"
              style={{ aspectRatio: 1 }}
            >
              <View className="flex-1 overflow-hidden rounded-[12px] bg-divider">
                {item.photos?.[0] ? (
                  <Image
                    source={item.photos[0]}
                    style={{ width: '100%', height: '100%' }}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                  />
                ) : (
                  <View className="flex-1 items-center justify-center">
                    <Text className="text-[28px]">{speciesDisplay[item.species].emoji}</Text>
                  </View>
                )}
                <View
                  style={{ backgroundColor: statusDisplay[item.status].color }}
                  className="absolute left-1 top-1 rounded-chip px-[6px] py-[2px]"
                >
                  <Text className="text-[9px] font-bold text-text-inverse">
                    {statusDisplay[item.status].label}
                  </Text>
                </View>
              </View>
            </Pressable>
          )}
        />
      ) : (
        <EmptyState
          icon={hasFilter ? 'search_off' : 'search'}
          title={hasFilter ? 'Nenhum resultado' : 'Busque no AniMap'}
          message={hasFilter ? 'Tente outros termos ou filtros.' : 'Digite um username ou escolha uma espécie.'}
        />
      )}
    </SafeAreaView>
  );
}
