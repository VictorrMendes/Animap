import { Modal as RNModal, Pressable, View } from 'react-native';

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

export function BottomSheet({ visible, onClose, children }: BottomSheetProps) {
  return (
    <RNModal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/50">
        <Pressable className="flex-1" onPress={onClose} />
        <View className="w-full overflow-hidden rounded-t-sheet bg-surface p-6 shadow-md">
          <View className="mb-6 h-[4px] w-[40px] self-center rounded-full bg-border" />
          {children}
        </View>
      </View>
    </RNModal>
  );
}
