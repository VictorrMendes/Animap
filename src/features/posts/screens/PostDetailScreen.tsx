import { FlashList } from '@shopify/flash-list';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnimalMatchingService } from '@/features/animals/services/AnimalMatchingService';
import { CommentCard } from '@/features/comments/components/CommentCard';
import { MapService } from '@/features/map/services/MapService';
import { useAddComment, useComments } from '@/features/comments/hooks/useComments';
import { useUser } from '@/features/profile/hooks/useUser';
import { PostStatus, Size } from '@/constants/enums';
import { EmptyState } from '@/shared/components/EmptyState';
import { Icon } from '@/shared/components/Icon';
import { colors } from '@/theme/tokens';
import type { AdoptionDetails, LostDetails, Post } from '@/types';

import { PostFooter } from '../components/PostFooter';
import { PostHeader } from '../components/PostHeader';
import { PostMedia } from '../components/PostMedia';
import { usePost } from '../hooks/usePost';
import { PostService } from '../services/PostService';

const sizeLabel: Record<Size, string> = {
  [Size.SMALL]: 'Pequeno',
  [Size.MEDIUM]: 'Médio',
  [Size.LARGE]: 'Grande',
};

function formatDate(millis: number): string {
  const d = new Date(millis);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}

function DetailRow({ label, value, valueColor }: { label: string; value: string; valueColor?: string }) {
  return (
    <View className="flex-row gap-3 border-b border-divider px-4 py-3">
      <Text className="w-[96px] font-semibold text-[13px] text-text-secondary">{label}</Text>
      <Text className="flex-1 font-semibold text-[14px] text-text-primary" style={valueColor ? { color: valueColor } : undefined}>
        {value}
      </Text>
    </View>
  );
}

function AttributeTag({ icon, label }: { icon: string; label: string }) {
  return (
    <View style={{ backgroundColor: '#EFEAF7' }} className="flex-row items-center gap-1 rounded-chip px-[8px] py-[4px]">
      <Icon name={icon} size={12} color={colors.statusAdoption} />
      <Text style={{ color: colors.statusAdoption }} className="font-bold text-[11px]">{label}</Text>
    </View>
  );
}

function LostSection({ details }: { details: LostDetails }) {
  return (
    <View>
      {details.breed ? <DetailRow label="Raça" value={details.breed} /> : null}
      {details.color ? <DetailRow label="Cor" value={details.color} /> : null}
      {details.size ? <DetailRow label="Porte" value={sizeLabel[details.size]} /> : null}
      {details.lastSeenAt ? <DetailRow label="Visto em" value={formatDate(details.lastSeenAt.toMillis())} /> : null}
      {details.contactPhone ? <DetailRow label="Contato" value={details.contactPhone} valueColor={colors.primary} /> : null}
      {details.reward ? <DetailRow label="Recompensa" value={details.reward} valueColor={colors.amber} /> : null}
    </View>
  );
}

function AdoptionSection({ details }: { details: AdoptionDetails }) {
  const tags: { icon: string; label: string }[] = [];
  if (details.neutered) tags.push({ icon: 'check', label: 'Castrado' });
  if (details.vaccinated) tags.push({ icon: 'vaccines', label: 'Vacinado' });
  if (details.dewormed) tags.push({ icon: 'medication', label: 'Vermifugado' });

  return (
    <View className="gap-3 px-4 py-3">
      {tags.length ? (
        <View className="flex-row flex-wrap gap-2">
          {tags.map((t) => (
            <AttributeTag key={t.label} icon={t.icon} label={t.label} />
          ))}
        </View>
      ) : null}
      {details.estimatedAge ? <Text className="text-[14px] text-text-primary">Idade estimada: {details.estimatedAge}</Text> : null}
      {details.size ? <Text className="text-[14px] text-text-primary">Porte: {sizeLabel[details.size]}</Text> : null}
    </View>
  );
}

export function PostDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: post, isLoading } = usePost(id);
  const { data: author } = useUser(post?.authorId);
  const commentsQuery = useComments(id);
  const addComment = useAddComment(id);
  const [text, setText] = useState('');
  const inputRef = useRef<TextInput>(null);

  const [showMatchModal, setShowMatchModal] = useState(false);
  const [candidates, setCandidates] = useState<Post[]>([]);
  const [isLoadingCandidates, setIsLoadingCandidates] = useState(false);
  const [isMatching, setIsMatching] = useState(false);

  const comments = commentsQuery.data?.pages.flatMap((p) => p.items) ?? [];

  function submit() {
    const value = text.trim();
    if (!value) return;
    setText('');
    addComment.mutate(value);
  }

  const header =
    post != null ? (
      <View>
        {author ? <PostHeader post={post} author={author} /> : null}
        <PostMedia post={post} />
        <PostFooter post={post} onCommentPress={() => inputRef.current?.focus()} />

        <View className="px-3 pb-1 pt-[2px]">
          <Text className="text-[14px] text-text-primary">
            {author ? <Text className="font-bold">{author.username} </Text> : null}
            {post.nickname ? <Text className="font-semibold text-primary-dark">{`"${post.nickname}" `}</Text> : null}
            <Text>{post.caption}</Text>
          </Text>
        </View>

        <View className="mt-2 h-[1px] bg-divider" />

        {post.animalId ? (
          <Pressable
            onPress={() => router.push({ pathname: '/(app)/animal/[id]', params: { id: post.animalId! } })}
            className="flex-row items-center gap-2 border-b border-divider px-4 py-3"
          >
            <Icon name="pets" size={18} color={colors.primary} />
            <Text className="flex-1 font-semibold text-[14px] text-primary">
              Ver perfil consolidado do animal
            </Text>
            <Icon name="chevron_right" size={20} color={colors.textDisabled} />
          </Pressable>
        ) : (post.status === PostStatus.LOST || post.status === PostStatus.FOUND || post.status === PostStatus.STREET) && post.location ? (
          <Pressable
            onPress={() => {
              setShowMatchModal(true);
              setIsLoadingCandidates(true);
              MapService.getPostsInBounds(post.location!, 10000)
                .then(posts => {
                  setCandidates(posts.filter(p => p.id !== post.id && p.species === post.species && !p.animalId));
                })
                .catch(() => Alert.alert('Erro', 'Falha ao buscar candidatos.'))
                .finally(() => setIsLoadingCandidates(false));
            }}
            className="flex-row items-center gap-2 border-b border-divider px-4 py-3"
          >
            <Icon name="search" size={18} color={colors.primary} />
            <Text className="flex-1 font-semibold text-[14px] text-primary">
              Este é o mesmo animal de outro post?
            </Text>
            <Icon name="chevron_right" size={20} color={colors.textDisabled} />
          </Pressable>
        ) : null}

        {post.status === PostStatus.ADOPTION && post.adoptionDetails ? (
          <AdoptionSection details={post.adoptionDetails} />
        ) : null}
        {(post.status === PostStatus.LOST || post.status === PostStatus.FOUND) && post.lostDetails ? (
          <LostSection details={post.lostDetails} />
        ) : null}

        <View className="border-t border-divider px-4 pb-1 pt-3 flex-row justify-between items-center">
          <Text className="font-bold text-[16px] text-text-primary">Comentários</Text>
          {post.authorId === author?.id ? (
            <Pressable
              onPress={() => {
                Alert.alert('Excluir', 'Tem certeza?', [
                  { text: 'Não', style: 'cancel' },
                  { text: 'Sim', style: 'destructive', onPress: () => {
                      PostService.deletePost(post.id, author.id, post.status)
                        .then(() => router.back())
                        .catch(() => {});
                    } 
                  }
                ]);
              }}
            >
              <Text className="text-[14px] text-error">Excluir Post</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    ) : null;

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-surface">
      <View className="h-[56px] flex-row items-center gap-2 border-b border-divider px-3">
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Icon name="arrow_back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text className="font-bold text-[18px] text-text-primary">Publicação</Text>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : !post ? (
        <EmptyState icon="error" title="Publicação não encontrada" message="Ela pode ter sido removida." />
      ) : (
        <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <FlashList
            data={comments}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <CommentCard comment={item} />}
            ListHeaderComponent={header}
            ListEmptyComponent={
              <Text className="px-4 py-6 text-center text-[13px] text-text-secondary">
                Seja o primeiro a comentar.
              </Text>
            }
            onEndReached={() => {
              if (commentsQuery.hasNextPage && !commentsQuery.isFetchingNextPage) {
                commentsQuery.fetchNextPage();
              }
            }}
            onEndReachedThreshold={0.6}
          />

          <View className="flex-row items-center gap-[10px] border-t border-divider bg-surface px-3 py-[10px]">
            <TextInput
              ref={inputRef}
              className="h-[44px] flex-1 rounded-chip border border-border bg-background px-[14px] font-sans text-[14px] text-text-primary"
              placeholder="Adicione um comentário..."
              placeholderTextColor={colors.textDisabled}
              value={text}
              onChangeText={setText}
              maxLength={500}
              onSubmitEditing={submit}
              returnKeyType="send"
            />
            <Pressable onPress={submit} disabled={addComment.isPending} hitSlop={6}>
              <Icon name="send" size={24} color={colors.primary} />
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      )}

      <Modal visible={showMatchModal} transparent animationType="slide" onRequestClose={() => setShowMatchModal(false)}>
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-surface rounded-t-[20px] h-[70%]">
            <View className="flex-row items-center justify-between px-4 py-4 border-b border-divider">
              <Text className="font-bold text-[16px] text-text-primary">Selecionar Post Candidato</Text>
              <Pressable onPress={() => setShowMatchModal(false)} hitSlop={8}>
                <Icon name="close" size={24} color={colors.textPrimary} />
              </Pressable>
            </View>
            {isLoadingCandidates ? (
              <ActivityIndicator className="mt-8" color={colors.primary} />
            ) : (
              <ScrollView className="flex-1">
                {candidates.length === 0 ? (
                  <Text className="p-6 text-center text-[14px] text-text-secondary">
                    Nenhum post candidato (mesma espécie) encontrado num raio de 10km.
                  </Text>
                ) : (
                  candidates.map(candidate => (
                    <Pressable
                      key={candidate.id}
                      onPress={() => {
                        Alert.alert('Sugerir Match', 'Tem certeza que este é o mesmo animal?', [
                          { text: 'Não', style: 'cancel' },
                          { text: 'Sim', onPress: () => {
                              setIsMatching(true);
                              AnimalMatchingService.proposeMatch(post!.id, candidate.id)
                                .then(() => {
                                  Alert.alert('Sucesso', 'Sugestão de match enviada!');
                                  setShowMatchModal(false);
                                })
                                .catch(e => Alert.alert('Erro', e.message))
                                .finally(() => setIsMatching(false));
                            }
                          }
                        ]);
                      }}
                      className="flex-row items-center gap-3 border-b border-divider px-4 py-3 active:bg-divider"
                    >
                      <Icon name="pets" size={24} color={colors.textSecondary} />
                      <View className="flex-1">
                        <Text className="font-semibold text-[14px] text-text-primary">
                          {candidate.nickname || 'Sem nome'}
                        </Text>
                        <Text className="text-[12px] text-text-secondary">{candidate.status}</Text>
                      </View>
                    </Pressable>
                  ))
                )}
              </ScrollView>
            )}
            {isMatching && (
              <View className="absolute inset-0 items-center justify-center bg-surface/50">
                <ActivityIndicator size="large" color={colors.primary} />
              </View>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
