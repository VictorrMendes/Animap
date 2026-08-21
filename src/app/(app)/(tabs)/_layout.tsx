import { Tabs } from 'expo-router';

import { Icon } from '@/shared/components/Icon';
import { colors } from '@/theme/tokens';

// Bottom tabs (briefing.md → Feed/Mapa/Registrar/Perdidos/Perfil).
// Nota: o tab bar customizado com FAB central (mockups/feed.html) é refinamento futuro.
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Feed', tabBarIcon: ({ color }) => <Icon name="home" size={26} color={color} /> }}
      />
      <Tabs.Screen
        name="map"
        options={{ title: 'Mapa', tabBarIcon: ({ color }) => <Icon name="map" size={26} color={color} /> }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: 'Registrar',
          tabBarIcon: ({ color }) => <Icon name="add_circle" size={26} color={color} />,
        }}
      />
      <Tabs.Screen
        name="search"
        options={{ 
          title: 'Busca', 
          tabBarIcon: ({ color }) => <Icon name="search" size={26} color={color} />,
        }}
      />
      <Tabs.Screen
        name="lost"
        options={{ 
          title: 'Perdidos', 
          tabBarIcon: ({ color }) => <Icon name="search" size={26} color={color} />,
          href: null 
        }}
      />
      <Tabs.Screen
        name="adoption"
        options={{ title: 'Adoção', tabBarIcon: ({ color }) => <Icon name="pets" size={26} color={color} /> }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Perfil', tabBarIcon: ({ color }) => <Icon name="person" size={26} color={color} /> }}
      />
    </Tabs>
  );
}
