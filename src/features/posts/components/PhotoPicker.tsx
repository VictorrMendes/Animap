import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Pressable, View } from 'react-native';

import { Icon } from '@/shared/components/Icon';
import { colors } from '@/theme/tokens';

const MAX_PHOTOS = 5;

// Grid de fotos (create-post.html): 1ª foto é a capa (ADR-015), até 5, remoção por toque no X.
export function PhotoPicker({
  uris,
  onChange,
}: {
  uris: string[];
  onChange: (uris: string[]) => void;
}) {
  async function add() {
    const remaining = MAX_PHOTOS - uris.length;
    if (remaining <= 0) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 1,
    });
    if (!result.canceled) {
      const picked = result.assets.map((a) => a.uri);
      onChange([...uris, ...picked].slice(0, MAX_PHOTOS));
    }
  }

  function remove(index: number) {
    onChange(uris.filter((_, i) => i !== index));
  }

  return (
    <View className="flex-row flex-wrap gap-2">
      {uris.map((uri, i) => (
        <View
          key={uri}
          style={{ width: '31%', aspectRatio: 1 }}
          className="overflow-hidden rounded-input bg-divider"
        >
          <Image source={uri} style={{ width: '100%', height: '100%' }} contentFit="cover" />
          {i === 0 ? (
            <View className="absolute bottom-[6px] left-[6px] rounded-chip bg-black/70 px-[7px] py-[3px]">
              <Icon name="workspace_premium" size={12} color={colors.textInverse} />
            </View>
          ) : null}
          <Pressable
            onPress={() => remove(i)}
            hitSlop={6}
            className="absolute right-1 top-1 h-6 w-6 items-center justify-center rounded-full bg-black/60"
          >
            <Icon name="close" size={16} color={colors.textInverse} />
          </Pressable>
        </View>
      ))}

      {uris.length < MAX_PHOTOS ? (
        <Pressable
          onPress={add}
          style={{ width: '31%', aspectRatio: 1 }}
          className="items-center justify-center rounded-input border-[1.5px] border-dashed border-border bg-surface"
        >
          <Icon name="add_a_photo" size={32} color={colors.textDisabled} />
        </Pressable>
      ) : null}
    </View>
  );
}
