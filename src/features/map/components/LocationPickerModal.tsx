import * as Location from 'expo-location';
import { useRef, useState } from 'react';
import { Modal, Pressable, Text, TextInput, View } from 'react-native';
import MapView, { type Region, UrlTile } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/shared/components/Button';
import { Icon } from '@/shared/components/Icon';
import { useLocation } from '@/shared/hooks/useLocation';
import { colors } from '@/theme/tokens';
import type { GeoLocation } from '@/shared/utils/geo';

import { CARTO_TILE_URL, MAX_TILE_Z } from '../constants';

const DEFAULT: GeoLocation = { latitude: -23.556, longitude: -46.695 };

/**
 * Seletor de localização: arraste o mapa até o ponto desejado (pin fixo no centro) e confirme.
 * Permite marcar um local diferente do atual (ex.: postar de casa marcando onde a foto foi tirada).
 */
export function LocationPickerModal({
  visible,
  initial,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  initial: GeoLocation | null;
  onConfirm: (location: GeoLocation) => void;
  onClose: () => void;
}) {
  const mapRef = useRef<MapView>(null);
  const { capture, loading } = useLocation();
  const start = initial ?? DEFAULT;
  const [center, setCenter] = useState<GeoLocation>(start);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const initialRegion: Region = { ...start, latitudeDelta: 0.02, longitudeDelta: 0.02 };

  async function locate() {
    const loc = await capture();
    if (loc) {
      setCenter(loc);
      mapRef.current?.animateToRegion({ ...loc, latitudeDelta: 0.01, longitudeDelta: 0.01 }, 400);
    }
  }

  async function search() {
    const q = query.trim();
    if (!q) return;
    setSearching(true);
    setSearchError(null);
    try {
      const results = await Location.geocodeAsync(q);
      const first = results[0];
      if (!first) {
        setSearchError('Endereço não encontrado.');
        return;
      }
      const loc = { latitude: first.latitude, longitude: first.longitude };
      setCenter(loc);
      mapRef.current?.animateToRegion({ ...loc, latitudeDelta: 0.01, longitudeDelta: 0.01 }, 400);
    } catch {
      setSearchError('Não foi possível buscar o endereço.');
    } finally {
      setSearching(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View className="flex-1">
        <MapView
          ref={mapRef}
          style={{ flex: 1 }}
          initialRegion={initialRegion}
          onRegionChangeComplete={(r) => setCenter({ latitude: r.latitude, longitude: r.longitude })}
        >
          <UrlTile urlTemplate={CARTO_TILE_URL} maximumZ={MAX_TILE_Z} />
        </MapView>

        {/* Pin fixo no centro (a ponta aponta o centro exato) */}
        <View
          pointerEvents="none"
          style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' }}
        >
          <View style={{ marginTop: -48 }}>
            <Icon name="location_on" size={48} color={colors.primary} />
          </View>
        </View>

        {/* Cabeçalho com busca de endereço */}
        <SafeAreaView edges={['top']} style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
          <View className="m-3 gap-2">
            <View
              className="flex-row items-center gap-2 rounded-input bg-surface px-3 shadow"
              style={{ height: 48 }}
            >
              <Pressable onPress={onClose} hitSlop={8}>
                <Icon name="close" size={22} color={colors.textPrimary} />
              </Pressable>
              <TextInput
                className="flex-1 font-sans text-[14px] text-text-primary"
                placeholder="Buscar endereço..."
                placeholderTextColor={colors.textDisabled}
                value={query}
                onChangeText={setQuery}
                onSubmitEditing={search}
                returnKeyType="search"
              />
              <Pressable onPress={search} hitSlop={8}>
                <Icon name={searching ? 'hourglass_empty' : 'search'} size={22} color={colors.primary} />
              </Pressable>
            </View>
            {searchError ? <Text className="px-2 text-[12px] text-error">{searchError}</Text> : null}
          </View>
        </SafeAreaView>

        {/* Localizar */}
        <Pressable
          onPress={locate}
          style={{ position: 'absolute', right: 16, bottom: 110 }}
          className="h-[52px] w-[52px] items-center justify-center rounded-full border border-border bg-surface shadow-lg"
        >
          <Icon name={loading ? 'hourglass_empty' : 'my_location'} size={24} color={colors.primary} />
        </Pressable>

        {/* Confirmar */}
        <SafeAreaView edges={['bottom']} style={{ position: 'absolute', bottom: 0, left: 0, right: 0 }} className="bg-surface">
          <View className="border-t border-divider p-4">
            <Button title="Confirmar localização" icon="check" onPress={() => onConfirm(center)} />
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
