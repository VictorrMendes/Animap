import { Modal as RNModal, Pressable, View } from 'react-native';

export interface ModalProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

export function Modal({ visible, onClose, children }: ModalProps) {
  return (
    <RNModal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 items-center justify-center bg-black/50 p-4">
        <Pressable className="absolute inset-0" onPress={onClose} />
        <View className="w-full max-w-[400px] overflow-hidden rounded-dialog bg-surface p-6 shadow-md">
          {children}
        </View>
      </View>
    </RNModal>
  );
}
