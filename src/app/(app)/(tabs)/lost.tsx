import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/shared/components/EmptyState';

export default function LostTab() {
  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      <EmptyState icon="search" title="Perdidos" message="Alerta comunitário de animais perdidos — em breve." />
    </SafeAreaView>
  );
}
