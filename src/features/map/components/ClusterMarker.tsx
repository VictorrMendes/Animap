import { useState } from 'react';
import { Text, View, Platform } from 'react-native';
import { Marker } from 'react-native-maps';

import { colors } from '@/theme/tokens';

export function ClusterMarker({
  latitude,
  longitude,
  count,
  onPress,
}: {
  latitude: number;
  longitude: number;
  count: number;
  onPress: () => void;
}) {
  const [tracks, setTracks] = useState(true);
  const label = count > 99 ? '99+' : String(count);

  return (
    <Marker
      coordinate={{ latitude, longitude }}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={tracks}
      onPress={onPress}
    >
      <View 
        onLayout={() => setTimeout(() => setTracks(false), Platform.OS === 'android' ? 1000 : 500)}
        style={{ width: 64, height: 64, alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent' }}
      >
        <View 
          style={{ 
            backgroundColor: colors.primary, 
            borderColor: '#ffffff', 
            borderWidth: 3,
            width: 50, 
            height: 50, 
            borderRadius: 25, 
            alignItems: 'center', 
            justifyContent: 'center' 
          }}
        >
          <Text style={{ color: '#ffffff', fontWeight: 'bold', fontSize: 16 }}>{label}</Text>
        </View>
      </View>
    </Marker>
  );
}
